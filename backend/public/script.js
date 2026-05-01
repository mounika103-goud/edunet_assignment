const API = "/api";

// --- State Management ---
let currentUser = {
    name: '',
    role: '',
    id: null
};
let allUsers = [];

// --- DOM Content Loaded ---
document.addEventListener('DOMContentLoaded', () => {
    initAuth();
    initForms();
    checkAuth();
});

function checkAuth() {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    
    if (token && userStr) {
        try {
            currentUser = JSON.parse(userStr);
            updateUIForRole();
            
            document.getElementById('view-auth').classList.add('hidden');
            document.getElementById('view-auth').classList.remove('flex');
            document.getElementById('view-app').classList.remove('hidden');
            document.getElementById('view-app').classList.add('flex');
            
            loadUsers();
            loadProjects();
            loadTasks();
        } catch(e) {
            logout();
        }
    }
}

// --- Initialization Functions ---
function initAuth() {
    const loginForm = document.getElementById('login-form');
    if(loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const email = loginForm.querySelector('input[type="email"]').value;
            const password = loginForm.querySelector('input[type="password"]').value;
            
            // Validation
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                return showToast('Please enter a valid email address.', 'error');
            }
            if (password.length < 6) {
                return showToast('Password must be at least 6 characters long.', 'error');
            }
            
            loginUser(email, password);
        });
    }

    const signupForm = document.getElementById('signup-form');
    if(signupForm) {
        signupForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const nameInput = document.getElementById('signup-name').value;
            const emailInput = document.getElementById('signup-email').value;
            const passwordInput = document.getElementById('signup-password').value;
            const roleSelect = document.getElementById('signup-role').value;
            
            // Validation
            if (nameInput.trim().length < 2) {
                return showToast('Name must be at least 2 characters long.', 'error');
            }
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(emailInput)) {
                return showToast('Please enter a valid email address.', 'error');
            }
            if (passwordInput.length < 6) {
                return showToast('Password must be at least 6 characters long.', 'error');
            }

            signupUser(nameInput, emailInput, passwordInput, roleSelect);
        });
    }
}

function toggleAuthMode(mode) {
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    const toggleLogin = document.getElementById('toggle-login-div');
    const toggleSignup = document.getElementById('toggle-signup-div');
    const subtitle = document.querySelector('.text-center p.text-slate-500'); // the subtitle

    if (mode === 'signup') {
        loginForm.classList.add('hidden');
        signupForm.classList.remove('hidden');
        toggleSignup.classList.add('hidden');
        toggleLogin.classList.remove('hidden');
        if(subtitle) subtitle.textContent = "Create a new workspace account";
    } else {
        signupForm.classList.add('hidden');
        loginForm.classList.remove('hidden');
        toggleLogin.classList.add('hidden');
        toggleSignup.classList.remove('hidden');
        if(subtitle) subtitle.textContent = "Sign in to your team workspace";
    }
}

function initForms() {
        const taskForm = document.getElementById('create-task-form');
    if(taskForm) {
        taskForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const title = taskForm.querySelector('input[type="text"]').value;
            const projectId = taskForm.querySelectorAll('select')[0].value;
            let assignedToId = taskForm.querySelectorAll('select')[1].value;
            const dueDate = taskForm.querySelector('input[type="date"]').value;
            const status = taskForm.querySelectorAll('select')[2].value;
            const priority = taskForm.querySelectorAll('select')[3].value;

            if (assignedToId === 'self') assignedToId = currentUser.id;
            else if (!assignedToId) assignedToId = null;

            if (!title || !projectId || !dueDate) {
                return showToast('Please fill all required fields', 'error');
            }

            try {
                showSpinner();
                const token = localStorage.getItem('token');
                const res = await fetch(`${API}/tasks`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        title, 
                        projectId, 
                        assignedToId: assignedToId || null, 
                        dueDate, 
                        status,
                        priority
                    })
                });

                const data = await res.json();
                if (!res.ok) throw new Error(data.message || 'Failed to create task');

                showToast('Task created successfully!', 'success');
                closeModal('task-modal');
                taskForm.reset();
                loadTasks(); // Reload tasks
            } catch (err) {
                showToast(err.message, 'error');
            } finally {
                hideSpinner();
            }
        });
    }

    const projectForm = document.getElementById('create-project-form');
    if(projectForm) {
        projectForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const name = projectForm.querySelector('input[type="text"]').value;
            const membersSelect = document.getElementById('project-members-select');
            const members = Array.from(membersSelect.selectedOptions).map(opt => parseInt(opt.value));
            const description = projectForm.querySelector('textarea').value;

            if (!name) {
                return showToast('Please enter a project name', 'error');
            }

            try {
                showSpinner();
                const token = localStorage.getItem('token');
                const res = await fetch(`${API}/projects`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ name, description, members })
                });

                const data = await res.json();
                if (!res.ok) throw new Error(data.message || 'Failed to create project');

                showToast('Project created successfully!', 'success');
                closeModal('project-modal');
                projectForm.reset();
                loadProjects(); // Reload projects
            } catch (err) {
                showToast(err.message, 'error');
            } finally {
                hideSpinner();
            }
        });
    }
}

// --- API Calls ---
async function loginUser(email, password) {
    try {
        showSpinner();

        const res = await fetch(`${API}/auth/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.message || "Login failed");
        }

        // Save token and user info
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data));
        currentUser = data;

        showToast("Login successful", "success");
        updateUIForRole();

        // Switch UI
        document.getElementById('view-auth').classList.add('hidden');
        document.getElementById('view-auth').classList.remove('flex');
        document.getElementById('view-app').classList.remove('hidden');
        document.getElementById('view-app').classList.add('flex');
        
        navigateTo('dashboard');

        // Load real data
        loadUsers();
        loadProjects();
        loadTasks();

    } catch (err) {
        showToast(err.message, "error");
    } finally {
        hideSpinner();
    }
}

async function signupUser(name, email, password, role) {
    try {
        showSpinner();

        const res = await fetch(`${API}/auth/signup`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ name, email, password, role })
        });

        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.message || "Signup failed");
        }

        // Save token and user info
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data));
        currentUser = data;

        showToast(`Welcome to TaskSync, ${data.name}!`, "success");
        updateUIForRole();

        // Switch UI
        document.getElementById('view-auth').classList.add('hidden');
        document.getElementById('view-auth').classList.remove('flex');
        document.getElementById('view-app').classList.remove('hidden');
        document.getElementById('view-app').classList.add('flex');

        // Load real data
        loadUsers();
        loadProjects();
        loadTasks();

    } catch (err) {
        showToast(err.message, "error");
    } finally {
        hideSpinner();
    }
}

async function loadUsers() {
    if (currentUser.role !== 'admin') return; // Only admins need the full user list
    try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${API}/users`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
        const users = await res.json();
        allUsers = users;

        // Populate Assignee dropdown
        const assigneeSelect = document.getElementById('task-assignee');
        if (assigneeSelect) {
            assigneeSelect.innerHTML = '<option class="bg-slate-900 text-white" value="" selected>Unassigned</option>' + 
                '<option class="bg-slate-900 text-white" value="self">Assign to Self</option>' +
                users.map(u => `<option class="bg-slate-900 text-white py-1" value="${u.id}">${u.name} (${u.role})</option>`).join('');
        }

        // Populate Project Members multiselect
        const membersSelect = document.getElementById('project-members-select');
        if (membersSelect) {
            membersSelect.innerHTML = users.map(u => `<option class="bg-slate-900 text-white p-2 border-b border-white/10 hover:bg-purple-500/20 transition-colors cursor-pointer" value="${u.id}">${u.name} (${u.role})</option>`).join('');
        }
    } catch (err) {
        console.error("Failed to load users", err);
    }
}

async function loadProjects() {
    try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${API}/projects`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const projects = await res.json();
        
        // Setup dropdowns for task creation
        const projectSelect = document.querySelectorAll('#create-task-form select')[0];
        if (projectSelect && currentUser.role === 'admin') {
            projectSelect.innerHTML = '<option value="" disabled selected>Select project</option>' + 
                projects.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
        }

        // Setup filter dropdown
        const filterSelect = document.querySelector('#content-tasks select');
        if (filterSelect) {
            filterSelect.innerHTML = '<option value="">All Projects</option>' + 
                projects.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
            
            // Add event listener to filter tasks
            filterSelect.onchange = (e) => loadTasks(e.target.value);
        }

        renderProjects(projects);
    } catch (err) {
        console.error("Failed to load projects", err);
    }
}

async function loadTasks(projectIdFilter = '') {
    try {
        const token = localStorage.getItem("token");
        const url = projectIdFilter ? `${API}/tasks?projectId=${projectIdFilter}` : `${API}/tasks`;
        
        const res = await fetch(url, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const json = await res.json();
        const tasks = json.data || [];

        renderTasks(tasks);
        renderDashboard(tasks); // Dashboard uses task stats
    } catch (err) {
        console.error("Failed to load tasks", err);
    }
}

async function updateTaskStatus(taskId, newStatus) {
    try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${API}/tasks/${taskId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ status: newStatus })
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to update task');

        showToast('Task status updated successfully', 'success');
        loadTasks(); // reload stats
    } catch (err) {
        showToast(err.message, 'error');
        loadTasks(); // revert dropdown visually
    }
}

// --- Navigation & UI State ---
function navigateTo(pageId) {
    // Define Page Titles
    const titles = {
        'dashboard': 'Dashboard',
        'projects': 'Projects',
        'tasks': 'All Tasks'
    };
    
    // Update Header Title
    document.getElementById('page-title').textContent = titles[pageId] || 'TaskSync';

    // Hide all content sections
    document.querySelectorAll('.content-section').forEach(el => {
        el.classList.add('hidden');
    });
    
    // Show active content section
    const targetSection = document.getElementById(`content-${pageId}`);
    if(targetSection) {
        targetSection.classList.remove('hidden');
    }

    // Update Sidebar Links styling
    document.querySelectorAll('.nav-link').forEach(el => {
        // Remove active styles
        el.classList.remove('active', 'bg-white/10', 'text-white', 'shadow-[inset_2px_0_0_rgba(168,85,247,1)]');
        el.classList.add('text-gray-400');
        
        // Reset icon styles
        const icon = el.querySelector('i');
        if(icon) {
            icon.classList.remove('text-purple-400', 'text-cyan-400', 'text-pink-400');
            icon.classList.add('text-gray-500');
        }
    });

    // Apply active styles to clicked link
    const activeLink = document.querySelector(`.nav-link[data-target="${pageId}"]`);
    if(activeLink) {
        activeLink.classList.add('active', 'bg-white/10', 'text-white', 'shadow-[inset_2px_0_0_rgba(168,85,247,1)]');
        activeLink.classList.remove('text-gray-400', 'hover:bg-white/5', 'hover:text-white');
        
        const activeIcon = activeLink.querySelector('i');
        if(activeIcon) {
            activeIcon.classList.remove('text-gray-500');
            // Add specific color based on target
            if(pageId === 'dashboard') activeIcon.classList.add('text-purple-400');
            else if(pageId === 'projects') activeIcon.classList.add('text-pink-400');
            else if(pageId === 'tasks') activeIcon.classList.add('text-cyan-400');
        }
    }

    // On mobile, close sidebar after navigation
    if (window.innerWidth < 768) {
        toggleSidebar(false);
    }
}

function toggleSidebar(forceShow) {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('mobile-overlay');
    
    if(!sidebar || !overlay) return;

    const isHidden = sidebar.classList.contains('hidden');
    const shouldShow = forceShow !== undefined ? forceShow : isHidden;

    if (shouldShow) {
        sidebar.classList.remove('hidden');
        sidebar.classList.add('absolute', 'inset-y-0', 'left-0', 'z-40');
        overlay.classList.remove('hidden');
        overlay.classList.add('block');
    } else {
        sidebar.classList.add('hidden');
        sidebar.classList.remove('absolute', 'inset-y-0', 'left-0', 'z-40');
        overlay.classList.add('hidden');
        overlay.classList.remove('block');
    }
}

function logout() {
    showSpinner();
    setTimeout(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        currentUser = { name: '', role: '', id: null };
        
        // Switch View
        document.getElementById('view-app').classList.add('hidden');
        document.getElementById('view-app').classList.remove('flex');
        
        document.getElementById('view-auth').classList.remove('hidden');
        document.getElementById('view-auth').classList.add('flex');
        
        // Reset to dashboard for next login
        navigateTo('dashboard');
        
        hideSpinner();
        showToast('Logged out successfully', 'info');
    }, 600);
}

// --- Role-Based Access Control ---
function updateUIForRole() {
    // Update User Profile Info
    document.getElementById('user-name').textContent = currentUser.name || 'User';
    document.getElementById('user-role-display').textContent = currentUser.role || 'member';
    
    const nameStr = currentUser.name || 'U';
    const avatarInitials = nameStr.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    const avatarEl = document.getElementById('user-avatar');
    avatarEl.textContent = avatarInitials;
    
    // Style avatar based on role
    if(currentUser.role === 'admin') {
        avatarEl.className = 'w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-sm mr-3 shadow-inner';
    } else {
        avatarEl.className = 'w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold text-sm mr-3 shadow-inner';
    }

    // Toggle Admin-Only Elements
    const adminElements = document.querySelectorAll('.admin-only');
    adminElements.forEach(el => {
        if (currentUser.role === 'admin') {
            el.classList.remove('hidden');
            if(el.tagName === 'BUTTON') {
                el.classList.add('inline-flex');
            }
        } else {
            el.classList.add('hidden');
            if(el.tagName === 'BUTTON') {
                el.classList.remove('inline-flex');
            }
        }
    });

    // Update Welcome Text
    const firstName = nameStr.split(' ')[0];
    document.getElementById('welcome-text').textContent = `Welcome back, ${firstName}!`;
}

// --- Modals, Spinners, Toasts ---
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if(modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if(modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}

function showSpinner() {
    const spinner = document.getElementById('global-spinner');
    if(spinner) spinner.classList.remove('hidden');
}

function hideSpinner() {
    const spinner = document.getElementById('global-spinner');
    if(spinner) spinner.classList.add('hidden');
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if(!container) return;

    const toast = document.createElement('div');
    const config = {
        success: {
            icon: '<i class="fa-solid fa-check text-emerald-400 text-lg"></i>',
            bg: 'bg-emerald-950/80',
            border: 'border-emerald-500/50',
            shadow: 'shadow-[0_0_20px_rgba(16,185,129,0.3)]',
            text: 'text-emerald-50'
        },
        error: {
            icon: '<i class="fa-solid fa-triangle-exclamation text-pink-400 text-lg"></i>',
            bg: 'bg-pink-950/80',
            border: 'border-pink-500/50',
            shadow: 'shadow-[0_0_20px_rgba(236,72,153,0.3)]',
            text: 'text-pink-50'
        },
        info: {
            icon: '<i class="fa-solid fa-circle-info text-cyan-400 text-lg"></i>',
            bg: 'bg-cyan-950/80',
            border: 'border-cyan-500/50',
            shadow: 'shadow-[0_0_20px_rgba(6,182,212,0.3)]',
            text: 'text-cyan-50'
        }
    };

    const style = config[type] || config.info;

    toast.className = `backdrop-blur-xl rounded-xl p-4 flex items-center gap-4 toast-enter min-w-[320px] max-w-md pointer-events-auto border ${style.border} ${style.bg} ${style.shadow} z-[100]`;
    toast.innerHTML = `
        <div class="flex-shrink-0 w-10 h-10 rounded-full bg-white/10 flex items-center justify-center border border-white/5">
            ${style.icon}
        </div>
        <p class="text-sm font-semibold ${style.text} flex-1 tracking-wide leading-relaxed">${message}</p>
        <button class="text-white/50 hover:text-white transition-colors p-2 flex-shrink-0" onclick="this.parentElement.remove()">
            <i class="fa-solid fa-xmark"></i>
        </button>
    `;

    container.appendChild(toast);
    setTimeout(() => {
        if(toast.parentElement) {
            toast.classList.replace('toast-enter', 'toast-exit');
            setTimeout(() => toast.remove(), 300);
        }
    }, 4000);
}

// --- Rendering Functions ---
function getStatusHTML(task, isInteractive = false) {
    const status = task.status;
    if (isInteractive) {
        const bgColors = {
            'done': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
            'in-progress': 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30',
            'pending': 'bg-white/5 text-gray-400 border-white/10'
        };
        const currentStyle = bgColors[status] || bgColors['pending'];
        
        return `
            <select class="text-[10px] font-bold uppercase tracking-widest border rounded-md px-2 py-1 outline-none transition-colors cursor-pointer ${currentStyle} focus:border-purple-500 glass-input" 
                    onchange="updateTaskStatus(${task.id}, this.value)">
                <option value="pending" ${status === 'pending' ? 'selected' : ''}>Pending</option>
                <option value="in-progress" ${status === 'in-progress' ? 'selected' : ''}>In Progress</option>
                <option value="done" ${status === 'done' ? 'selected' : ''}>Done</option>
            </select>
        `;
    }

    if (status === 'done') return `<span class="inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shadow-[0_0_10px_rgba(16,185,129,0.2)]"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 shadow-[0_0_5px_rgba(16,185,129,0.8)]"></span>DONE</span>`;
    if (status === 'in-progress') return `<span class="inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-yellow-500/10 text-yellow-400 border border-yellow-500/30 shadow-[0_0_10px_rgba(234,179,8,0.2)]"><span class="w-1.5 h-1.5 rounded-full bg-yellow-400 mr-1.5 shadow-[0_0_5px_rgba(234,179,8,0.8)]"></span>ACTIVE</span>`;
    return `<span class="inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-white/5 text-gray-400 border border-white/10"><span class="w-1.5 h-1.5 rounded-full bg-gray-400 mr-1.5"></span>PENDING</span>`;
}

function getPriorityHTML(priority) {
    if (priority === 'critical') return `<span class="inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-red-500/10 text-red-400 border border-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.4)] animate-pulse">CRITICAL</span>`;
    if (priority === 'high') return `<span class="inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-orange-500/10 text-orange-400 border border-orange-500/30">HIGH</span>`;
    if (priority === 'low') return `<span class="inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/30">LOW</span>`;
    return `<span class="inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-gray-500/10 text-gray-400 border border-gray-500/30">MEDIUM</span>`;
}

function renderDashboard(tasks) {
    const total = tasks.length;
    const done = tasks.filter(t => t.status === 'done').length;
    const progress = tasks.filter(t => t.status === 'in-progress').length;
    
    // Simplistic overdue check (if due date is past today and not done)
    const today = new Date().toISOString().split('T')[0];
    const overdue = tasks.filter(t => t.status !== 'done' && t.dueDate && t.dueDate < today).length;

    document.getElementById('stat-total').textContent = total;
    document.getElementById('stat-done').textContent = done;
    document.getElementById('stat-progress').textContent = progress;
    document.getElementById('stat-overdue').textContent = overdue;

    const recentTasks = tasks.slice(0, 4);
    const tbody = document.getElementById('dashboard-tasks-body');
    
    if (recentTasks.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="px-8 py-6 text-center text-gray-500">No recent processes.</td></tr>`;
        return;
    }

    tbody.innerHTML = recentTasks.map(t => `
        <tr class="hover:bg-white/5 transition-colors group">
            <td class="px-8 py-4 font-bold text-white">${t.title}</td>
            <td class="px-8 py-4 text-gray-400">${t.Project ? t.Project.name : 'Unknown Project'}</td>
            <td class="px-8 py-4">${getStatusHTML(t, false)}</td>
            <td class="px-8 py-4 text-right ${(t.dueDate && t.dueDate < today && t.status !== 'done') ? 'text-pink-500 font-bold' : 'text-gray-500'}">
                ${t.dueDate ? t.dueDate.split('T')[0] : 'N/A'}
            </td>
        </tr>
    `).join('');
}

function renderProjects(projects) {
    const container = document.getElementById('projects-container');
    const emptyState = document.getElementById('empty-projects');
    
    if (projects.length === 0) {
        container.classList.add('hidden');
        emptyState.classList.remove('hidden');
        return;
    }

    container.classList.remove('hidden');
    emptyState.classList.add('hidden');
    
    container.innerHTML = projects.map(p => `
        <div class="glass-panel rounded-2xl p-6 hover:-translate-y-1 transition-transform group flex flex-col h-full border border-white/10 hover:border-purple-500/30 hover:shadow-[0_0_20px_rgba(168,85,247,0.2)]">
            <div class="flex justify-between items-start mb-4">
                <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 text-pink-400 flex items-center justify-center transition-colors group-hover:from-purple-500/30 group-hover:to-pink-500/30 shadow-[inset_0_0_10px_rgba(236,72,153,0.2)]">
                    <i class="fa-solid fa-network-wired text-xl"></i>
                </div>
                ${currentUser.role === 'admin' ? `
                <button class="text-gray-500 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity p-1">
                    <i class="fa-solid fa-ellipsis-vertical"></i>
                </button>
                ` : ''}
            </div>
            <h3 class="font-bold text-white text-xl mb-2 tracking-wide">${p.name}</h3>
            <p class="text-gray-400 text-sm mb-6 line-clamp-2 flex-1">${p.description}</p>
            
            <div class="flex items-center justify-between mt-auto pt-4 border-t border-white/10">
                <div class="flex items-center">
                    <div class="text-[10px] font-bold uppercase tracking-wider text-gray-500">${p.members ? p.members.length : 0} Members</div>
                </div>
                <button onclick="viewProjectTasks(${p.id}, '${p.name}')" class="text-cyan-400 hover:text-cyan-300 text-sm font-bold uppercase tracking-wider transition-colors z-10 relative">Access</button>
            </div>
        </div>
    `).join('');
}

function renderTasks(tasks) {
    const tbody = document.getElementById('tasks-table-body');
    const emptyState = document.getElementById('empty-tasks');
    
    if (tasks.length === 0) {
        tbody.parentElement.classList.add('hidden');
        emptyState.classList.remove('hidden');
        return;
    }

    tbody.parentElement.classList.remove('hidden');
    emptyState.classList.add('hidden');

    const today = new Date().toISOString().split('T')[0];

    tbody.innerHTML = tasks.map(t => {
        // Only admins or the assigned member can update the status
        const canUpdateStatus = currentUser.role === 'admin' || (t.assignedToId === currentUser.id);
        const assigneeName = t.assignedUser ? t.assignedUser.name : 'Unassigned';

        return `
            <tr class="hover:bg-white/5 transition-colors group">
                <td class="px-8 py-4">
                    <p class="font-bold text-white tracking-wide">${t.title}</p>
                </td>
                <td class="px-8 py-4 text-gray-400">${t.Project ? t.Project.name : 'Unknown Project'}</td>
                <td class="px-8 py-4">
                    <div class="flex items-center">
                        <div class="w-8 h-8 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-xs font-bold mr-3 shadow-[0_0_10px_rgba(6,182,212,0.2)]">${assigneeName.charAt(0).toUpperCase()}</div>
                        <span class="text-gray-300 font-medium">${assigneeName}</span>
                    </div>
                </td>
                <td class="px-8 py-4">
                    ${getPriorityHTML(t.priority)}
                </td>
                <td class="px-8 py-4">
                    ${getStatusHTML(t, canUpdateStatus)}
                </td>
                <td class="px-8 py-4 text-right ${(t.dueDate && t.dueDate < today && t.status !== 'done') ? 'text-pink-500 font-bold' : 'text-gray-500'}">
                    ${t.dueDate ? t.dueDate.split('T')[0] : 'N/A'}
                </td>
            </tr>
        `;
    }).join('');
}

function viewProjectTasks(projectId, projectName) {
    navigateTo('tasks');
    
    const selects = document.querySelectorAll('#content-tasks select');
    if(selects.length > 0) {
        selects[0].value = projectId;
        loadTasks(projectId);
        showToast(`Filtering tasks for ${projectName}`, 'info');
    }
}
