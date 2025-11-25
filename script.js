// This file now acts as the Frontend Controller. 
// All data manipulation is handled via AJAX calls to PHP files.

// --- Data Cache & Constants ---
// This array now holds data fetched from the database
let maintenanceRequests = []; 
const STATUS_OPTIONS = ['New', 'Assigned', 'In Progress', 'Completed'];
let selectedRequestId = null; 

// Helper lists are still maintained here for the dropdown UI generation
const medicalHelpers = [
    { id: 101, name: 'Dr. Evelyn Reed (Official)' },
    { id: 102, name: 'Pharmacist John Doe' }
];

const nonMedicalHelpers = [
    { id: 201, name: 'Technician Mike Chen' },
    { id: 202, name: 'Technician Sarah Lee' }
];

// --- SHARED UTILITY FUNCTIONS ---

function generateStatusOptions(currentStatus) {
    return STATUS_OPTIONS.map(status => 
        `<option value="${status}" ${status === currentStatus ? 'selected' : ''}>${status}</option>`
    ).join('');
}

function closeModal() {
    document.getElementById('assignment-modal').style.display = "none";
}

window.onclick = function(event) {
    const modal = document.getElementById('assignment-modal');
    if (event.target == modal) {
        closeModal();
    }
    const profileModal = document.getElementById('profile-modal');
    if (event.target == profileModal) {
        toggleProfileModal();
    }
}

// --- CORE DATA FETCHING FUNCTION (NEW) ---

/**
 * Fetches data from the backend and reloads the current dashboard view.
 */
function loadRequestsAndRender() {
    fetch('fetch_requests.php')
        .then(response => {
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            return response.json();
        })
        .then(data => {
            // Update the global cache with fresh data
            maintenanceRequests = data; 
            
            // Re-render the page based on the current URL
            const path = window.location.pathname;

            if (path.includes('official_dashboard.html') && typeof renderDashboard === 'function') {
                renderDashboard();
            } else if (path.includes('helper_dashboard.html') && typeof renderHelperDashboard === 'function') {
                // NOTE: Hardcoded helper name for demo. This should be dynamic post-login.
                renderHelperDashboard('Technician Mike Chen'); 
            } 
            // Note: Staff report page doesn't need immediate rendering logic here
        })
        .catch(error => {
            console.error('Error fetching maintenance requests:', error);
            // Alerting user of database issue
            if (document.getElementById('request-table-body')) {
                 document.getElementById('request-table-body').innerHTML = '<tr><td colspan="8" style="text-align:center; color: red;">Failed to load data from the server. Check XAMPP/MySQL connection.</td></tr>';
            }
        });
}

// --- 1. PROFILE MODAL FUNCTIONS ---

function toggleProfileModal(userName, role) {
    const modal = document.getElementById('profile-modal');
    const userInfo = document.getElementById('profile-user-info');
    const historyContent = document.getElementById('profile-history-content');
    
    // Toggle visibility
    if (modal.style.display === "block") {
        modal.style.display = "none";
        return;
    }

    userInfo.textContent = `User: ${userName} | Role: ${role.charAt(0).toUpperCase() + role.slice(1)}`;
    
    let userHistory = [];
    let tableHeaders = '';
    
    if (role === 'staff') {
        userHistory = maintenanceRequests.filter(req => req.reportedBy === userName);
        tableHeaders = `
            <th>ID</th>
            <th>Description</th>
            <th>Location</th>
            <th>Category</th>
            <th>Status</th>
        `;
    } else if (role === 'helper') {
        userHistory = maintenanceRequests.filter(req => req.assignedTo === userName);
        tableHeaders = `
            <th>ID</th>
            <th>Description</th>
            <th>Location</th>
            <th>Priority</th>
            <th>Status</th>
        `;
    } else if (role === 'official') {
        userHistory = maintenanceRequests;
        tableHeaders = `
            <th>ID</th>
            <th>Description</th>
            <th>Assigned To</th>
            <th>Priority</th>
            <th>Status</th>
        `;
    }

    let historyHtml = `
        <h3>${role === 'staff' ? 'Report History' : 'Full Task Overview'} (${userHistory.length} Total)</h3>
        <div class="table-responsive">
            <table class="requests-table profile-table">
                <thead><tr>${tableHeaders}</tr></thead>
                <tbody>
    `;
    
    if (userHistory.length === 0) {
        historyHtml += `<tr><td colspan="5" style="text-align:center; padding: 20px;">No relevant history found.</td></tr>`;
    } else {
        userHistory.forEach(req => {
            const statusClass = req.status.replace(/\s/g, '');
            let rowData = '';
            
            if (role === 'staff') {
                rowData = `
                    <td>${req.id}</td>
                    <td>${req.description}</td>
                    <td>${req.location}</td>
                    <td>${req.category}</td>
                    <td><span class="status-tag status-${statusClass}">${req.status.toUpperCase()}</span></td>
                `;
            } else if (role === 'helper') {
                rowData = `
                    <td>${req.id}</td>
                    <td>${req.description}</td>
                    <td>${req.location}</td>
                    <td><span class="priority-tag priority-${req.priority}">${req.priority.toUpperCase()}</span></td>
                    <td><span class="status-tag status-${statusClass}">${req.status.toUpperCase()}</span></td>
                `;
            } else if (role === 'official') {
                rowData = `
                    <td>${req.id}</td>
                    <td>${req.description}</td>
                    <td>${req.assignedTo}</td>
                    <td><span class="priority-tag priority-${req.priority}">${req.priority.toUpperCase()}</span></td>
                    <td><span class="status-tag status-${statusClass}">${req.status.toUpperCase()}</span></td>
                `;
            }
            historyHtml += `<tr>${rowData}</tr>`;
        });
    }

    historyHtml += `
                </tbody>
            </table>
        </div>
    `;

    historyContent.innerHTML = historyHtml;
    modal.style.display = "block";
}


// --- 2. HELPER DASHBOARD FUNCTIONS (AJAX Update) ---

function renderHelperDashboard(helperName) {
    const tableBody = document.getElementById('helper-table-body');
    
    // Filter tasks: Non-Medical tasks assigned to the current helper AND not completed
    let helperTasks = maintenanceRequests.filter(req => 
        req.category === 'Non-Medical' && 
        req.assignedTo === helperName &&
        req.status !== 'Completed' 
    );
    
    tableBody.innerHTML = ''; 

    if (helperTasks.length === 0) {
        document.getElementById('no-tasks').style.display = 'block';
        return;
    } else {
        document.getElementById('no-tasks').style.display = 'none';
    }

    helperTasks.forEach(request => {
        const row = tableBody.insertRow();
        
        row.innerHTML = `
            <td>${request.id}</td>
            <td>${request.description}</td>
            <td>${request.location}</td>
            <td><span class="priority-tag priority-${request.priority}">${request.priority.toUpperCase()}</span></td>
            <td><span class="status-tag status-${request.status.replace(/\s/g, '')}">${request.status.toUpperCase()}</span></td>
            <td>
                <select class="status-select" 
                        onchange="updateTaskStatus(${request.id}, this.value)">
                    ${generateStatusOptions(request.status)}
                </select>
            </td>
        `;
    });
}

function updateTaskStatus(requestId, newStatus) {
    const formData = new FormData();
    formData.append('requestId', requestId);
    formData.append('newStatus', newStatus);

    fetch('update_status.php', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            alert(data.message);
            // Reload all data and re-render the dashboard to update the status tag display
            loadRequestsAndRender(); 
        } else {
            console.error("Error updating status:", data.message);
            alert("Error: " + data.message);
        }
    })
    .catch(error => {
        console.error("Network error updating status:", error);
        alert("Network error updating status. Check console.");
    });
}


// --- 3. OFFICIAL DASHBOARD FUNCTIONS (AJAX Update) ---

function renderDashboard() {
    const tableBody = document.getElementById('request-table-body');
    const categoryFilter = document.getElementById('category-filter').value;
    const statusFilter = document.getElementById('status-filter').value;
    
    let filteredRequests = maintenanceRequests;

    if (categoryFilter !== 'All') {
        filteredRequests = filteredRequests.filter(req => req.category === categoryFilter);
    }

    if (statusFilter !== 'All') {
        filteredRequests = filteredRequests.filter(req => req.status === statusFilter);
    }
    
    tableBody.innerHTML = '';

    if (filteredRequests.length === 0) {
        document.getElementById('no-requests').style.display = 'block';
        return;
    } else {
        document.getElementById('no-requests').style.display = 'none';
    }


    filteredRequests.forEach(request => {
        const row = tableBody.insertRow();
        
        row.innerHTML = `
            <td>${request.id}</td>
            <td>${request.description}</td>
            <td>${request.location}</td>
            <td><span class="priority-tag priority-${request.priority}">${request.priority.toUpperCase()}</span></td>
            <td class="category-${request.category}">${request.category}</td>
            <td>${request.assignedTo}</td>
            <td><span class="status-tag status-${request.status.replace(/\s/g, '')}">${request.status.toUpperCase()}</span></td>
            <td>
                <button class="action-btn" onclick="openAssignmentModal(${request.id}, '${request.category}', '${request.assignedTo}')">
                    <i class="fas fa-user-plus"></i> Assign
                </button>
            </td>
        `;
    });
}


function openAssignmentModal(id, category, assignedTo) {
    selectedRequestId = id;
    const modal = document.getElementById('assignment-modal');
    const assigneeSelect = document.getElementById('assignee-select');
    
    document.getElementById('modal-request-id').textContent = id;
    document.getElementById('modal-request-category').textContent = category;
    document.getElementById('assignment-message').style.display = 'none';

    assigneeSelect.innerHTML = '<option value="">-- Select Assignee --</option>';

    let helpers = [];
    
    if (category === 'Medical') {
        helpers = medicalHelpers;
    } else if (category === 'Non-Medical') {
        helpers = nonMedicalHelpers;
    }

    helpers.forEach(helper => {
        const option = document.createElement('option');
        option.value = helper.name;
        option.textContent = helper.name;
        assigneeSelect.appendChild(option);
    });

    if (assignedTo !== 'Unassigned') {
        assigneeSelect.value = assignedTo;
    }

    modal.style.display = "block";
}


function performAssignment() {
    const assigneeName = document.getElementById('assignee-select').value;
    const messageArea = document.getElementById('assignment-message');
    
    if (!assigneeName) {
        messageArea.textContent = 'Please select a person to assign this task.';
        messageArea.style.color = '#e74c3c';
        messageArea.style.display = 'block';
        return;
    }

    const formData = new FormData();
    formData.append('requestId', selectedRequestId);
    formData.append('assigneeName', assigneeName);

    fetch('assign_helper.php', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            messageArea.textContent = data.message;
            messageArea.style.color = '#155724';
            messageArea.style.display = 'block';

            // After success, reload all requests and re-render the dashboard
            setTimeout(() => {
                closeModal();
                loadRequestsAndRender(); 
            }, 1500);
        } else {
            messageArea.textContent = `Error: ${data.message}`;
            messageArea.style.color = '#e74c3c';
            messageArea.style.display = 'block';
        }
    })
    .catch(error => {
        console.error("Assignment network error:", error);
        messageArea.textContent = 'Network error: Could not connect to the server.';
        messageArea.style.color = '#e74c3c';
        messageArea.style.display = 'block';
    });
}

// --- 4. LOGIN & REPORTING FUNCTIONS (AJAX Update) ---

function handleLogin(role, event) {
    event.preventDefault();

    const form = event.target;
    const username = form.elements.username.value;
    const password = form.elements.password.value;
    const messageElement = form.querySelector('.role-message');

    if (!username || !password) {
        messageElement.textContent = "Please enter both username and password.";
        messageElement.style.color = '#e74c3c';
        return;
    }

    messageElement.textContent = '';
    
    if (role === 'staff') {
        window.location.href = 'staff_report.html';
    } else if (role === 'helper') {
        window.location.href = 'helper_dashboard.html';
    } else if (role === 'official') {
        window.location.href = 'official_dashboard.html';
    }
}


function submitReport(event) {
    event.preventDefault(); 

    const form = document.getElementById('issueReportForm');
    const messageArea = document.getElementById('form-message');

    if (!form.checkValidity()) {
         messageArea.textContent = 'Please fill in all required fields.';
         messageArea.style.color = '#e74c3c';
         messageArea.style.display = 'block';
         return;
    }

    // Use FormData to prepare data for PHP POST request
    const formData = new FormData(form);
    
    // Send the data to submit_report.php
    fetch('submit_report.php', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            messageArea.textContent = data.message;
            messageArea.style.backgroundColor = '#d4edda';
            messageArea.style.color = '#155724';
            messageArea.style.border = '1px solid #c3e6cb';
            form.reset(); 
        } else {
            messageArea.textContent = `Error submitting issue: ${data.message}`;
            messageArea.style.backgroundColor = '#f8d7da';
            messageArea.style.color = '#721c24';
            messageArea.style.border = '1px solid #f5c6cb';
        }
        messageArea.style.display = 'block';
        setTimeout(() => { messageArea.style.display = 'none'; }, 5000); 
    })
    .catch(error => {
        console.error("Report submission network error:", error);
        messageArea.textContent = 'Network error: Could not connect to the server.';
        messageArea.style.backgroundColor = '#f8d7da';
        messageArea.style.color = '#721c24';
        messageArea.style.border = '1px solid #f5c6cb';
        messageArea.style.display = 'block';
    });
}

// --- INITIAL LOAD ---
document.addEventListener('DOMContentLoaded', loadRequestsAndRender);