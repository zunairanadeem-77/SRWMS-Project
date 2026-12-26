
// SRWMS - Main JavaScript File

const USERS_KEY = "srwmsUsers";
const CURRENT_USER_KEY = "srwmsCurrentUser";
const REQUESTS_KEY = "srwmsRequests";
const TECHNICIANS_KEY = "srwmsTechnicians";
const WORK_ORDERS_KEY = "srwmsWorkOrders";
const FEEDBACK_KEY = "srwmsFeedback";

function getData(key) {
    return JSON.parse(localStorage.getItem(key)) || [];
}

function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

function getCurrentUser() {
    return JSON.parse(localStorage.getItem(CURRENT_USER_KEY));
}

function logout() {
    localStorage.removeItem(CURRENT_USER_KEY);
    window.location.href = "authentication.html";
}

// Role-based page protection
function checkAccess(allowedRoles) {
    const user = getCurrentUser();

    if (!user) {
        window.location.href = "authentication.html";
        return false;
    }

    if (!allowedRoles.includes(user.role)) {
        alert("Access denied! You are not authorized.");
        redirectByRole(user.role);
        return false;
    }

    return true;
}

function redirectByRole(role) {
    const pages = {
        Customer: "customer_request.html",
        Technician: "technician_dashboard.html",
        Manager: "manager_dashboard.html",
        Admin: "admin_dashboard.html"
    };

    window.location.href = pages[role] || "authentication.html";
}

// Page protection used in the HTML pages
function protect(allowedRoles) {
    return checkAccess(allowedRoles);
}

// Switch between login and register boxes
function showRegister() {
    document.getElementById("loginBox").hidden = true;
    document.getElementById("registerBox").hidden = false;
}

function showLogin() {
    document.getElementById("registerBox").hidden = true;
    document.getElementById("loginBox").hidden = false;
}

// Fill request and technician dropdowns on the work order page
function loadWorkOrderOptions() {
    const requestSelect = document.getElementById("requestId");
    const technicianSelect = document.getElementById("technicianEmail");

    if (!requestSelect || !technicianSelect) return;

    const orders = getData(WORK_ORDERS_KEY);

    const openRequests = getData(REQUESTS_KEY).filter(
        r => !orders.some(o => o.requestId === r.id)
    );

    requestSelect.innerHTML = '<option value="">Select Request</option>' +
        openRequests.map(r =>
            `<option value="${r.id}">${r.title} - ${r.customerName}</option>`
        ).join("");

    technicianSelect.innerHTML = '<option value="">Select Technician</option>' +
        getData(TECHNICIANS_KEY).map(t =>
            `<option value="${t.email}">${t.name} - ${t.email}</option>`
        ).join("");
}

// Registration
function registerUser(event) {
    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value;
    const role = document.getElementById("role").value;

    let users = getData(USERS_KEY);

    if (users.some(user => user.email === email)) {
        alert("Email already registered. Please login.");
        return;
    }

    const newUser = {
        id: Date.now(),
        name,
        email,
        password,
        role
    };

    users.push(newUser);
    saveData(USERS_KEY, users);

    alert("Registration successful! Please login.");
    window.location.href = "authentication.html?mode=login";
}

// Login
function loginUser(event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;

    const users = getData(USERS_KEY);

    const user = users.find(
        u => u.email === email && u.password === password
    );

    if (!user) {
        alert("Invalid email or password.");
        return;
    }

    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
    alert("Login successful!");
    redirectByRole(user.role);
}

// Requests
function submitRequest(event) {
    event.preventDefault();

    const user = getCurrentUser();

    if (!user || user.role !== "Customer") {
        alert("Only customers can submit requests.");
        return;
    }

    const request = {
        id: Date.now(),
        customerName: user.name,
        customerEmail: user.email,
        title: document.getElementById("title").value,
        description: document.getElementById("description").value,
        date: new Date().toISOString().split("T")[0],
        status: "New"
    };

    const requests = getData(REQUESTS_KEY);
    requests.push(request);
    saveData(REQUESTS_KEY, requests);

    alert("Service request submitted successfully!");
    event.target.reset();
    displayCustomerRequests();
}

function displayCustomerRequests() {
    const user = getCurrentUser();
    const container = document.getElementById("requestList");

    if (!container || !user) return;

    const requests = getData(REQUESTS_KEY).filter(
        r => r.customerEmail === user.email
    );

    container.innerHTML = requests.map(r => `
        <div class="card">
            <h3>${r.title}</h3>
            <p>${r.description}</p>
            <p>Status: ${r.status}</p>
            <p>Date: ${r.date}</p>
        </div>
    `).join("");
}

// Technician management
function addTechnician(event) {
    event.preventDefault();

    const name = document.getElementById("technicianName").value.trim();
    const email = document.getElementById("technicianEmail").value.trim().toLowerCase();

    const technicians = getData(TECHNICIANS_KEY);

    if (technicians.some(t => t.email === email)) {
        alert("Technician already exists.");
        return;
    }

    technicians.push({ id: Date.now(), name, email });
    saveData(TECHNICIANS_KEY, technicians);

    alert("Technician added successfully!");
    event.target.reset();
    displayTechnicians();
}

function displayTechnicians() {
    const container = document.getElementById("technicianList");
    if (!container) return;

    container.innerHTML = getData(TECHNICIANS_KEY).map(t => `
        <div class="card">
            <h3>${t.name}</h3>
            <p>${t.email}</p>
        </div>
    `).join("");
}

// Create work order
function createWorkOrder(event) {
    event.preventDefault();

    const requestId = Number(document.getElementById("requestId").value);
    const technicianEmail = document.getElementById("technicianEmail").value;

    const requests = getData(REQUESTS_KEY);
    const technicians = getData(TECHNICIANS_KEY);
    const orders = getData(WORK_ORDERS_KEY);

    const request = requests.find(r => r.id === requestId);
    const technician = technicians.find(t => t.email === technicianEmail);

    if (!request || !technician) {
        alert("Please select a valid request and technician.");
        return;
    }

    if (orders.some(o => o.requestId === requestId)) {
        alert("A work order already exists for this request.");
        return;
    }

    const order = {
        id: Date.now(),
        requestId,
        customerEmail: request.customerEmail,
        technicianName: technician.name,
        technicianEmail: technician.email,
        title: request.title,
        status: "Assigned",
        date: new Date().toISOString().split("T")[0]
    };

    orders.push(order);
    saveData(WORK_ORDERS_KEY, orders);

    request.status = "Assigned";
    saveData(REQUESTS_KEY, requests);

    alert("Work order created successfully!");
    event.target.reset();
    loadWorkOrderOptions();
    displayWorkOrders();
}

// Work order display
function displayWorkOrders() {
    const container = document.getElementById("workOrderList");
    if (!container) return;

    container.innerHTML = getData(WORK_ORDERS_KEY).map(o => `
        <div class="card">
            <h3>${o.title}</h3>
            <p>Technician: ${o.technicianName}</p>
            <p>Status: ${o.status}</p>
        </div>
    `).join("");
}

// Technician dashboard
function displayAssignedOrders() {
    const user = getCurrentUser();
    const container = document.getElementById("assignedOrders");

    if (!container || !user) return;

    const orders = getData(WORK_ORDERS_KEY).filter(
        o => o.technicianEmail === user.email
    );

    container.innerHTML = orders.map(o => `
        <div class="card">
            <h3>${o.title}</h3>
            <p>Status: ${o.status}</p>
            <button onclick="updateWorkOrderStatus(${o.id}, 'In Progress')"
                ${o.status !== "Assigned" ? "disabled" : ""}>
                Start Work
            </button>
            <button onclick="updateWorkOrderStatus(${o.id}, 'Completed')"
                ${o.status !== "In Progress" ? "disabled" : ""}>
                Mark as Completed
            </button>
        </div>
    `).join("");
}

// Update work order status
function updateWorkOrderStatus(id, newStatus) {
    const user = getCurrentUser();

    if (!user || user.role !== "Technician") {
        alert("Only technicians can update work orders.");
        return;
    }

    const orders = getData(WORK_ORDERS_KEY);
    const order = orders.find(o => o.id === id);

    if (!order || order.technicianEmail !== user.email) {
        alert("You are not authorized to update this order.");
        return;
    }

    if (
        (order.status === "Assigned" && newStatus !== "In Progress") ||
        (order.status === "In Progress" && newStatus !== "Completed")
    ) {
        alert("Invalid status update.");
        return;
    }

    order.status = newStatus;
    saveData(WORK_ORDERS_KEY, orders);

    const requests = getData(REQUESTS_KEY);
    const request = requests.find(r => r.id === order.requestId);

    if (request) {
        request.status = newStatus;
        saveData(REQUESTS_KEY, requests);
    }

    displayAssignedOrders();
    alert("Work order status updated!");
}

// Feedback
function submitFeedback(event) {
    event.preventDefault();

    const user = getCurrentUser();

    if (!user || user.role !== "Customer") {
        alert("Only customers can submit feedback.");
        return;
    }

    const feedback = {
        id: Date.now(),
        customerEmail: user.email,
        message: document.getElementById("feedbackMessage").value,
        date: new Date().toISOString().split("T")[0]
    };

    const feedbackList = getData(FEEDBACK_KEY);
    feedbackList.push(feedback);
    saveData(FEEDBACK_KEY, feedbackList);

    alert("Feedback submitted successfully!");
    event.target.reset();
}

// Reports
function displayReports() {
    const requests = getData(REQUESTS_KEY);
    const orders = getData(WORK_ORDERS_KEY);
    const technicians = getData(TECHNICIANS_KEY);
    const feedback = getData(FEEDBACK_KEY);

    const pending = requests.filter(r =>
        r.status === "New" || r.status === "Assigned"
    ).length;

    const completed = orders.filter(o =>
        o.status === "Completed"
    ).length;

    const overdue = requests.filter(r =>
        r.status !== "Completed" &&
        (Date.now() - new Date(r.date).getTime()) > 7 * 86400000
    ).length;

    const report = document.getElementById("reportSummary");

    if (report) {
        report.innerHTML = `
            <div class="card"><h3>Total Requests: ${requests.length}</h3></div>
            <div class="card"><h3>Pending Requests: ${pending}</h3></div>
            <div class="card"><h3>Completed Orders: ${completed}</h3></div>
            <div class="card"><h3>Technicians: ${technicians.length}</h3></div>
            <div class="card"><h3>Feedback: ${feedback.length}</h3></div>
            <div class="card"><h3>Overdue Requests: ${overdue}</h3></div>
        `;
    }
}