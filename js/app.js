const API_BASE = "http://localhost:8080/api";
const ENDPOINTS = {
  login: `${API_BASE}/auth/login`,
  registro: `${API_BASE}/auth/registro`,
  logout: `${API_BASE}/auth/logout`,
  users: `${API_BASE}/usuarios`,
  clientes: `${API_BASE}/clientes`,
  empleados: `${API_BASE}/empleados`,
  perfiles: `${API_BASE}/perfiles`,
  proyectos: `${API_BASE}/proyectos`,
  reportes: `${API_BASE}/reportes/proyectos`,
};

const state = {
  username: sessionStorage.getItem('username') || null,
  role: sessionStorage.getItem('role') || null,
  confirmAction: null,
  confirmArgs: null,
};

const elements = {
  loginView: document.getElementById('loginView'),
  mainView: document.getElementById('mainView'),
  userInfo: document.getElementById('userInfo'),
  roleBadge: document.getElementById('roleBadge'),
  menuItems: document.querySelectorAll('#menuItems [data-section]'),
  sections: document.querySelectorAll('.main-section'),
  loaderOverlay: document.getElementById('loader'),
  alertPlaceholder: document.getElementById('alertPlaceholder'),
  loginForm: document.getElementById('loginForm'),
  registerForm: document.getElementById('registerForm'),
  showLoginFormButton: document.getElementById('showLoginFormButton'),
  showRegisterFormButton: document.getElementById('showRegisterFormButton'),
  loginFormWrapper: document.getElementById('loginFormWrapper'),
  registerFormWrapper: document.getElementById('registerFormWrapper'),
  logoutButton: document.getElementById('logoutButton'),
  searchClientesButton: document.getElementById('searchClientesButton'),
  clienteSearch: document.getElementById('clienteSearch'),
  clienteForm: document.getElementById('clienteForm'),
  cancelClienteButton: document.getElementById('cancelClienteButton'),
  usersTableBody: document.getElementById('usersTableBody'),
  clientesTableBody: document.getElementById('clientesTableBody'),
  empleadosTableBody: document.getElementById('empleadosTableBody'),
  perfilesTableBody: document.getElementById('perfilesTableBody'),
  proyectosTableBody: document.getElementById('proyectosTableBody'),
  countUsers: document.getElementById('countUsers'),
  countClientes: document.getElementById('countClientes'),
  countProyectos: document.getElementById('countProyectos'),
  countReportes: document.getElementById('countReportes'),
  downloadReportButton: document.getElementById('downloadReportButton'),
};

const forms = {
  userForm: document.getElementById('userForm'),
  empleadoForm: document.getElementById('empleadoForm'),
  perfilForm: document.getElementById('perfilForm'),
  proyectoForm: document.getElementById('proyectoForm'),
};

const registerFormElements = {
  username: document.getElementById('registerUsername'),
  email: document.getElementById('registerEmail'),
  password: document.getElementById('registerPassword'),
  role: document.getElementById('registerRole'),
};

const modalElements = {
  editUserModal: document.getElementById('editUserModal'),
  editEmpleadoModal: document.getElementById('editEmpleadoModal'),
  editPerfilModal: document.getElementById('editPerfilModal'),
  editProyectoModal: document.getElementById('editProyectoModal'),
  confirmModal: document.getElementById('confirmModal'),
  confirmMessage: document.getElementById('confirmMessage'),
  confirmDeleteButton: document.getElementById('confirmDeleteButton'),
};

const selectElements = {
  userRole: document.getElementById('userRole'),
  empleadoPerfil: document.getElementById('empleadoPerfil'),
  proyectoCliente: document.getElementById('proyectoCliente'),
  proyectoEmpleados: document.getElementById('proyectoEmpleados'),
};

const modals = {
  user: null,
  empleado: null,
  perfil: null,
  proyecto: null,
  confirm: null,
};

let currentEntity = null;

function showLoader() {
  if (!elements.loaderOverlay) return;
  elements.loaderOverlay.classList.remove('d-none');
}

function hideLoader() {
  if (!elements.loaderOverlay) return;
  elements.loaderOverlay.classList.add('d-none');
}

function showAlert(message, type = 'success', duration = 5000) {
  const wrapper = document.createElement('div');
  wrapper.innerHTML = `
    <div class="alert alert-${type} alert-dismissible fade show shadow" role="alert">
      ${message}
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Cerrar"></button>
    </div>
  `;
  elements.alertPlaceholder.append(wrapper);
  const alertElement = wrapper.querySelector('.alert');
  const bs = window.bootstrap;
  setTimeout(() => {
    if (bs?.Alert) {
      const alert = bs.Alert.getOrCreateInstance(alertElement);
      alert.close();
    } else {
      alertElement.remove();
    }
  }, duration);
}

function setSession({ username, role }) {
  const finalRole = (role && String(role).toUpperCase()) || 'GUEST';
  state.username = username;
  state.role = finalRole;
  sessionStorage.setItem('username', username);
  sessionStorage.setItem('role', finalRole);
}

function clearSession() {
  state.username = null;
  state.role = null;
  sessionStorage.removeItem('username');
  sessionStorage.removeItem('role');
}

async function fetchJson(url, options = {}) {
  showLoader();
  try {
    const config = {
      ...options,
    };
    if (config.body && !(config.body instanceof FormData)) {
      config.headers = {
        'Content-Type': 'application/json',
        ...(config.headers || {}),
      };
      config.body = JSON.stringify(config.body);
    } else {
      config.headers = {
        ...(config.headers || {}),
      };
    }
    const response = await fetch(url, config);
    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await response.json() : null;
    if (!response.ok) {
      let message = data?.message || response.statusText || 'Error en la petición';
      if (response.status === 401) {
        message = 'No autenticado. Debes iniciar sesión.';
      } else if (response.status === 403) {
        message = 'No tienes permisos para esta acción.';
      }
      throw new Error(message);
    }
    return data;
  } finally {
    hideLoader();
  }
}

function resetForm(form) {
  form.reset();
  form.classList.remove('was-validated');
}

function validateForm(form) {
  form.classList.add('was-validated');
  return form.checkValidity();
}

function hideAllSections() {
  elements.sections.forEach((section) => {
    section.classList.remove('active');
    section.classList.add('d-none');
  });
}

function setActiveMenu(sectionId) {
  elements.menuItems.forEach((item) => {
    item.classList.toggle('active', item.dataset.section === sectionId);
  });
}

function showSection(sectionId) {
  hideAllSections();
  const section = document.getElementById(sectionId);
  if (section) {
    section.classList.remove('d-none');
    section.classList.add('active');
    setActiveMenu(sectionId);
  }
}

function updateLayout() {
  elements.userInfo.textContent = state.username ? `${state.username}` : '';
  elements.roleBadge.textContent = state.role ? String(state.role).toUpperCase() : 'GUEST';
  aplicarPermisosPorRol();
}

function openModal(modalName) {
  const bs = window.bootstrap;
  if (!bs?.Modal) {
    showAlert('Bootstrap JS no se cargó correctamente.', 'warning');
    return;
  }
  if (!modals[modalName]) {
    modals[modalName] = new bs.Modal(modalElements[`${modalName}Modal`]);
  }
  modals[modalName].show();
}

function closeModal(modalName) {
  if (modals[modalName]) {
    modals[modalName].hide();
  }
}

function configureModals() {
  ['user', 'empleado', 'perfil', 'proyecto'].forEach((modalName) => {
    const modalEl = modalElements[`${modalName}Modal`];
    modalEl.addEventListener('show.bs.modal', (event) => {
      const button = event.relatedTarget;
      const mode = button?.dataset.mode || 'create';
      const title = mode === 'create' ? `Nuevo ${modalName}` : `Editar ${modalName}`;
      modalEl.querySelector('.modal-title').textContent = title;
      if (mode === 'create') {
        const form = modalEl.querySelector('form');
        resetForm(form);
        const hidden = form.querySelector('input[type="hidden"]');
        if (hidden) hidden.value = '';
      }
    });
  });

  modalElements.confirmDeleteButton.addEventListener('click', () => {
    if (typeof state.confirmAction === 'function') {
      state.confirmAction(...state.confirmArgs);
      state.confirmAction = null;
      state.confirmArgs = null;
    }
    closeModal('confirm');
  });
}

const sectionLoaders = {
  dashboardSection: () => {},
  usuariosSection: listUsers,
  clientesSection: () => listClientes(),
  empleadosSection: listEmpleados,
  perfilesSection: listPerfiles,
  proyectosSection: listProyectos,
  reportesSection: () => {},
  welcomeSection: () => {},
};

function configureMenu() {
  elements.menuItems.forEach((item) => {
    item.addEventListener('click', () => {
      showSection(item.dataset.section);
      const loader = sectionLoaders[item.dataset.section];
      if (typeof loader === 'function') {
        loader();
      }
    });
  });
}

function renderModuleMessage(sectionId, message) {
  const section = document.getElementById(sectionId);
  if (!section) return;
  section.innerHTML = `\n    <div class="card shadow-sm">\n      <div class="card-body">\n        <div class="alert alert-warning mb-0">${message}</div>\n      </div>\n    </div>\n  `;
}

function aplicarPermisosPorRol() {
  const role = (state.role || 'GUEST').toString().toUpperCase();
  
  // Define which sections are allowed per role
  const allowed = {
    ADMIN: ['dashboardSection','usuariosSection','empleadosSection','perfilesSection','clientesSection','proyectosSection','reportesSection'],
    USER: ['dashboardSection','clientesSection','proyectosSection','reportesSection'],
    GUEST: ['welcomeSection'],
  };
  
  const showList = allowed[role] || allowed.GUEST;
  
  // Hide/show menu items
  elements.menuItems.forEach((item) => {
    const section = item.dataset.section;
    if (showList.includes(section)) {
      item.style.display = '';
      item.classList.remove('disabled');
    } else {
      item.style.display = 'none';
      item.classList.add('disabled');
    }
  });
  
  // Hide/show content sections
  elements.sections.forEach((section) => {
    const sectionId = section.id;
    if (showList.includes(sectionId)) {
      section.classList.remove('d-none');
    } else {
      section.classList.add('d-none');
    }
  });
  
  // If current visible section is hidden by role, switch to first allowed
  const currentActive = Array.from(elements.menuItems).find(i => i.classList.contains('active'))?.dataset.section;
  const activeSection = currentActive ? document.getElementById(currentActive) : null;
  
  if (!activeSection || activeSection.classList.contains('d-none') || !showList.includes(currentActive)) {
    const first = showList[0];
    if (first) {
      showSection(first);
      // Set menu item as active
      elements.menuItems.forEach(item => {
        item.classList.toggle('active', item.dataset.section === first);
      });
    }
  }
}

function setupListeners() {
  elements.loginForm.addEventListener('submit', handleLogin);
  elements.registerForm.addEventListener('submit', handleRegister);
  elements.showLoginFormButton.addEventListener('click', () => switchAuthForm(true));
  elements.showRegisterFormButton.addEventListener('click', () => switchAuthForm(false));
  elements.logoutButton.addEventListener('click', handleLogout);
  elements.searchClientesButton.addEventListener('click', searchClientes);
  elements.clienteForm.addEventListener('submit', handleClienteSubmit);
  elements.cancelClienteButton.addEventListener('click', resetClienteForm);
  forms.userForm.addEventListener('submit', handleUserSubmit);
  forms.empleadoForm.addEventListener('submit', handleEmpleadoSubmit);
  forms.perfilForm.addEventListener('submit', handlePerfilSubmit);
  forms.proyectoForm.addEventListener('submit', handleProyectoSubmit);
  elements.downloadReportButton.addEventListener('click', downloadReport);
  configureModals();
  configureMenu();
}

async function handleLogin(event) {
  event.preventDefault();
  if (!validateForm(elements.loginForm)) return;
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value.trim();
  try {
    const response = await fetch(ENDPOINTS.login, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    if (!response.ok) {
      let message = response.statusText || 'Error en el inicio de sesión';
      if (response.status === 401) {
        message = 'No autenticado. Debes iniciar sesión.';
      } else if (response.status === 403) {
        message = 'No tienes permisos para esta acción.';
      }
      throw new Error(message);
    }

    let result = null;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      result = await response.json();
    }

    // Backend may return Spanish keys: "usuario" and "rol"
    const name = result?.usuario || result?.usuarioCliente || result?.username || result?.user?.username || username;
    const role = result?.rol || result?.role || result?.user?.role || null;

    setSession({ username: name, role });
    elements.loginView.classList.add('d-none');
    elements.mainView.classList.remove('d-none');
    updateLayout();
    showAlert('Inicio de sesión correcto.', 'success');
  } catch (error) {
    showAlert(`Error de acceso: ${error.message}`, 'danger');
  }
}

async function handleLogout() {
  try {
    await fetchJson(ENDPOINTS.logout, { method: 'POST' });
  } catch (error) {
    console.warn('Logout local:', error.message);
  }
  clearSession();
  elements.mainView.classList.add('d-none');
  elements.loginView.classList.remove('d-none');
  showAlert('Sesión cerrada.', 'info');
}

function switchAuthForm(showLogin) {
  elements.loginFormWrapper.classList.toggle('d-none', !showLogin);
  elements.registerFormWrapper.classList.toggle('d-none', showLogin);
  elements.showLoginFormButton.classList.toggle('active', showLogin);
  elements.showRegisterFormButton.classList.toggle('active', !showLogin);
}

async function handleRegister(event) {
  event.preventDefault();
  if (!validateForm(elements.registerForm)) return;
  const payload = {
    username: registerFormElements.username.value.trim(),
    email: registerFormElements.email.value.trim(),
    password: registerFormElements.password.value.trim(),
    role: registerFormElements.role.value,
  };
  try {
    await fetchJson(ENDPOINTS.registro, { method: 'POST', body: {
      username: payload.username,
      email: payload.email,
      password: payload.password,
      rol: payload.role,
    } });
    showAlert('Registro exitoso. Por favor inicia sesión.', 'success');
    switchAuthForm(true);
    resetForm(elements.registerForm);
  } catch (error) {
    showAlert(`Error al registrar: ${error.message}`, 'danger');
  }
}

async function loadAllResources() {
  updateLayout();
  await Promise.all([listUsers(), listClientes(), listEmpleados(), listPerfiles(), listProyectos()]);
}

async function listUsers() {
  try {
    const users = await fetchJson(ENDPOINTS.users, { method: 'GET' });
    renderUsers(users || []);
    elements.countUsers.textContent = Array.isArray(users) ? users.length : 0;
  } catch (error) {
    if (error.message === 'No tienes permisos para esta acción.') {
      renderModuleMessage('usuariosSection', 'No tienes permisos para acceder a este módulo.');
      elements.countUsers.textContent = 0;
    } else {
      showAlert(`No se pudo cargar usuarios: ${error.message}`, 'danger');
    }
  }
}

async function listClientes(query = '') {
  try {
    const url = query ? `${ENDPOINTS.clientes}?nombre=${encodeURIComponent(query)}` : ENDPOINTS.clientes;
    const clientes = await fetchJson(url, { method: 'GET' });
    renderClientes(clientes || []);
    elements.countClientes.textContent = Array.isArray(clientes) ? clientes.length : 0;
    populateClienteOptions(clientes || []);
  } catch (error) {
    if (error.message === 'No tienes permisos para esta acción.') {
      renderModuleMessage('clientesSection', 'No tienes permisos para acceder a este módulo.');
      elements.countClientes.textContent = 0;
    } else {
      showAlert(`No se pudo cargar clientes: ${error.message}`, 'danger');
    }
  }
}

async function listEmpleados() {
  try {
    const empleados = await fetchJson(ENDPOINTS.empleados, { method: 'GET' });
    renderEmpleados(empleados || []);
    populateEmpleadoOptions(empleados || []);
  } catch (error) {
    if (error.message === 'No tienes permisos para esta acción.') {
      renderModuleMessage('empleadosSection', 'No tienes permisos para acceder a este módulo.');
    } else {
      showAlert(`No se pudo cargar empleados: ${error.message}`, 'danger');
    }
  }
}

async function listPerfiles() {
  try {
    const perfiles = await fetchJson(ENDPOINTS.perfiles, { method: 'GET' });
    renderPerfiles(perfiles || []);
    populatePerfilOptions(perfiles || []);
  } catch (error) {
    if (error.message === 'No tienes permisos para esta acción.') {
      renderModuleMessage('perfilesSection', 'No tienes permisos para acceder a este módulo.');
    } else {
      showAlert(`No se pudo cargar perfiles: ${error.message}`, 'danger');
    }
  }
}

async function listProyectos() {
  try {
    const proyectos = await fetchJson(ENDPOINTS.proyectos, { method: 'GET' });
    renderProyectos(proyectos || []);
    elements.countProyectos.textContent = Array.isArray(proyectos) ? proyectos.length : 0;
  } catch (error) {
    if (error.message === 'No tienes permisos para esta acción.') {
      renderModuleMessage('proyectosSection', 'No tienes permisos para acceder a este módulo.');
      elements.countProyectos.textContent = 0;
    } else {
      showAlert(`No se pudo cargar proyectos: ${error.message}`, 'danger');
    }
  }
}

function renderUsers(users) {
  elements.usersTableBody.innerHTML = '';
  if (!Array.isArray(users)) return;
  users.forEach((user) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${user.id ?? ''}</td>
      <td>${user.username ?? ''}</td>
      <td>${user.email ?? ''}</td>
      <td>${user.role ?? ''}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-primary me-2" data-action="edit-user" data-id="${user.id}" data-username="${user.username}" data-email="${user.email}" data-role="${user.role}"><i class="bi bi-pencil-fill"></i></button>
        <button class="btn btn-sm btn-outline-danger" data-action="delete-user" data-id="${user.id}" data-name="${user.username}"><i class="bi bi-trash-fill"></i></button>
      </td>
    `;
    elements.usersTableBody.appendChild(row);
  });
  attachUserTableActions();
}

function renderClientes(clientes) {
  elements.clientesTableBody.innerHTML = '';
  if (!Array.isArray(clientes)) return;
  clientes.forEach((cliente) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${cliente.id ?? ''}</td>
      <td>${cliente.nombre ?? ''}</td>
      <td>${cliente.correo ?? ''}</td>
      <td>${cliente.telefono ?? ''}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-primary me-2" data-action="edit-cliente" data-id="${cliente.id}" data-nombre="${cliente.nombre}" data-correo="${cliente.correo}" data-telefono="${cliente.telefono}"><i class="bi bi-pencil-fill"></i></button>
        <button class="btn btn-sm btn-outline-danger" data-action="delete-cliente" data-id="${cliente.id}" data-name="${cliente.nombre}"><i class="bi bi-trash-fill"></i></button>
      </td>
    `;
    elements.clientesTableBody.appendChild(row);
  });
  attachClienteTableActions();
}

function renderEmpleados(empleados) {
  elements.empleadosTableBody.innerHTML = '';
  if (!Array.isArray(empleados)) return;
  empleados.forEach((empleado) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${empleado.id ?? ''}</td>
      <td>${empleado.nombre ?? ''}</td>
      <td>${empleado.cargo ?? ''}</td>
      <td>${empleado.correo ?? ''}</td>
      <td>${empleado.perfil?.especialidad ?? ''}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-primary me-2" data-action="edit-empleado" data-id="${empleado.id}" data-nombre="${empleado.nombre}" data-cargo="${empleado.cargo}" data-correo="${empleado.correo}" data-perfil-id="${empleado.perfil?.id ?? ''}"><i class="bi bi-pencil-fill"></i></button>
        <button class="btn btn-sm btn-outline-danger" data-action="delete-empleado" data-id="${empleado.id}" data-name="${empleado.nombre}"><i class="bi bi-trash-fill"></i></button>
      </td>
    `;
    elements.empleadosTableBody.appendChild(row);
  });
  attachEmpleadoTableActions();
}

function renderPerfiles(perfiles) {
  elements.perfilesTableBody.innerHTML = '';
  if (!Array.isArray(perfiles)) return;
  perfiles.forEach((perfil) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${perfil.id ?? ''}</td>
      <td>${perfil.especialidad ?? ''}</td>
      <td>${perfil.nivel ?? ''}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-primary me-2" data-action="edit-perfil" data-id="${perfil.id}" data-bio="${perfil.bio ?? perfil.biografia ?? ''}" data-especialidad="${perfil.especialidad ?? ''}" data-nivel="${perfil.nivel ?? ''}"><i class="bi bi-pencil-fill"></i></button>
        <button class="btn btn-sm btn-outline-danger" data-action="delete-perfil" data-id="${perfil.id}" data-name="${perfil.especialidad}"><i class="bi bi-trash-fill"></i></button>
      </td>
    `;
    elements.perfilesTableBody.appendChild(row);
  });
  attachPerfilTableActions();
}

function renderProyectos(proyectos) {
  elements.proyectosTableBody.innerHTML = '';
  if (!Array.isArray(proyectos)) return;
  proyectos.forEach((proyecto) => {
    const clienteName = proyecto.cliente?.nombre || proyecto.cliente?.nombreCliente || '';
    const fecha = proyecto.fechaInicio || proyecto.fecha || proyecto.fechaInicioProyecto || '';
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${proyecto.id ?? ''}</td>
      <td>${proyecto.nombre ?? ''}</td>
      <td>${clienteName}</td>
      <td>${proyecto.presupuesto ?? ''}</td>
      <td>${fecha}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-primary me-2" data-action="edit-proyecto" data-id="${proyecto.id}" data-nombre="${proyecto.nombre}" data-fecha="${fecha}" data-cliente-id="${proyecto.cliente?.id ?? ''}" data-presupuesto="${proyecto.presupuesto ?? ''}" data-descripcion="${proyecto.descripcion ?? ''}" data-empleados='${JSON.stringify((proyecto.empleados || []).map((item) => item.id))}'><i class="bi bi-pencil-fill"></i></button>
        <button class="btn btn-sm btn-outline-danger" data-action="delete-proyecto" data-id="${proyecto.id}" data-name="${proyecto.nombre}"><i class="bi bi-trash-fill"></i></button>
      </td>
    `;
    elements.proyectosTableBody.appendChild(row);
  });
  attachProyectoTableActions();
}

function attachUserTableActions() {
  elements.usersTableBody.querySelectorAll('[data-action="edit-user"]').forEach((button) => {
    button.addEventListener('click', () => openUserEditModal(button.dataset));
  });
  elements.usersTableBody.querySelectorAll('[data-action="delete-user"]').forEach((button) => {
    button.addEventListener('click', () => confirmDelete('user', button.dataset.id, button.dataset.name));
  });
}

function attachClienteTableActions() {
  elements.clientesTableBody.querySelectorAll('[data-action="edit-cliente"]').forEach((button) => {
    button.addEventListener('click', () => openClienteEdit(button.dataset));
  });
  elements.clientesTableBody.querySelectorAll('[data-action="delete-cliente"]').forEach((button) => {
    button.addEventListener('click', () => confirmDelete('cliente', button.dataset.id, button.dataset.name));
  });
}

function attachEmpleadoTableActions() {
  elements.empleadosTableBody.querySelectorAll('[data-action="edit-empleado"]').forEach((button) => {
    button.addEventListener('click', () => openEmpleadoEdit(button.dataset));
  });
  elements.empleadosTableBody.querySelectorAll('[data-action="delete-empleado"]').forEach((button) => {
    button.addEventListener('click', () => confirmDelete('empleado', button.dataset.id, button.dataset.name));
  });
}

function attachPerfilTableActions() {
  elements.perfilesTableBody.querySelectorAll('[data-action="edit-perfil"]').forEach((button) => {
    button.addEventListener('click', () => openPerfilEdit(button.dataset));
  });
  elements.perfilesTableBody.querySelectorAll('[data-action="delete-perfil"]').forEach((button) => {
    button.addEventListener('click', () => confirmDelete('perfil', button.dataset.id, button.dataset.name));
  });
}

function attachProyectoTableActions() {
  elements.proyectosTableBody.querySelectorAll('[data-action="edit-proyecto"]').forEach((button) => {
    button.addEventListener('click', () => openProyectoEdit(button.dataset));
  });
  elements.proyectosTableBody.querySelectorAll('[data-action="delete-proyecto"]').forEach((button) => {
    button.addEventListener('click', () => confirmDelete('proyecto', button.dataset.id, button.dataset.name));
  });
}

function openUserEditModal(data) {
  const form = forms.userForm;
  form.querySelector('#userId').value = data.id || '';
  form.querySelector('#userUsername').value = data.username || '';
  form.querySelector('#userEmail').value = data.email || '';
  form.querySelector('#userPassword').value = '';
  form.querySelector('#userRole').value = data.role || '';
  openModal('user');
}

function openClienteEdit(data) {
  document.getElementById('clienteId').value = data.id || '';
  document.getElementById('clienteNombre').value = data.nombre || '';
  document.getElementById('clienteCorreo').value = data.correo || '';
  document.getElementById('clienteTelefono').value = data.telefono || '';
}

function openEmpleadoEdit(data) {
  const form = forms.empleadoForm;
  form.querySelector('#empleadoId').value = data.id || '';
  form.querySelector('#empleadoNombre').value = data.nombre || '';
  form.querySelector('#empleadoCargo').value = data.cargo || '';
  form.querySelector('#empleadoCorreo').value = data.correo || '';
  form.querySelector('#empleadoPerfil').value = data.perfilId || '';
  openModal('empleado');
}

function openPerfilEdit(data) {
  const form = forms.perfilForm;
  form.querySelector('#perfilId').value = data.id || '';
  form.querySelector('#perfilBio').value = data.bio || data.biografia || '';
  form.querySelector('#perfilEspecialidad').value = data.especialidad || '';
  form.querySelector('#perfilNivel').value = data.nivel || '';
  openModal('perfil');
}

function openProyectoEdit(data) {
  const form = forms.proyectoForm;
  form.querySelector('#proyectoId').value = data.id || '';
  form.querySelector('#proyectoNombre').value = data.nombre || '';
  form.querySelector('#proyectoDescripcion').value = data.descripcion || '';
  form.querySelector('#proyectoFecha').value = data.fecha || '';
  form.querySelector('#proyectoCliente').value = data.clienteId || '';
  form.querySelector('#proyectoPresupuesto').value = data.presupuesto || '';
  const empleadoIds = JSON.parse(data.empleados || '[]');
  Array.from(selectElements.proyectoEmpleados.options).forEach((option) => {
    option.selected = empleadoIds.includes(option.value) || empleadoIds.includes(Number(option.value));
  });
  openModal('proyecto');
}

function confirmDelete(entity, id, name) {
  state.confirmAction = deleteEntity;
  state.confirmArgs = [entity, id];
  modalElements.confirmMessage.textContent = `¿Estás seguro de eliminar ${name || 'este registro'}?`;
  openModal('confirm');
}

async function deleteEntity(entity, id) {
  const endpointMap = {
    user: `${ENDPOINTS.users}/${id}`,
    cliente: `${ENDPOINTS.clientes}/${id}`,
    empleado: `${ENDPOINTS.empleados}/${id}`,
    perfil: `${ENDPOINTS.perfiles}/${id}`,
    proyecto: `${ENDPOINTS.proyectos}/${id}`,
  };
  if (!endpointMap[entity]) {
    showAlert('El endpoint de eliminación no está configurado para este recurso.', 'warning');
    return;
  }
  try {
    await fetchJson(endpointMap[entity], { method: 'DELETE' });
    showAlert('Registro eliminado correctamente.', 'success');
    // Refresh only the affected list instead of loading all resources
    if (entity === 'user') await listUsers();
    else if (entity === 'cliente') await listClientes();
    else if (entity === 'empleado') await listEmpleados();
    else if (entity === 'perfil') await listPerfiles();
    else if (entity === 'proyecto') await listProyectos();
  } catch (error) {
    showAlert(`Error al eliminar: ${error.message}`, 'danger');
  }
}

async function handleUserSubmit(event) {
  event.preventDefault();
  const form = forms.userForm;
  if (!validateForm(form)) return;
  const id = form.querySelector('#userId').value;
  const payload = {
    username: form.querySelector('#userUsername').value.trim(),
    email: form.querySelector('#userEmail').value.trim(),
    role: form.querySelector('#userRole').value,
  };
  const password = form.querySelector('#userPassword').value.trim();
  if (password) {
    payload.password = password;
  }
  try {
    if (id) {
      await fetchJson(`${ENDPOINTS.users}/${id}`, { method: 'PUT', body: payload });
      showAlert('Usuario actualizado con éxito.', 'success');
    } else {
      await fetchJson(ENDPOINTS.users, { method: 'POST', body: payload });
      showAlert('Usuario creado con éxito.', 'success');
    }
    closeModal('user');
    await listUsers();
  } catch (error) {
    showAlert(`Error al guardar usuario: ${error.message}`, 'danger');
  }
}

async function handleClienteSubmit(event) {
  event.preventDefault();
  const form = elements.clienteForm;
  if (!validateForm(form)) return;
  const id = document.getElementById('clienteId').value;
  const payload = {
    nombre: document.getElementById('clienteNombre').value.trim(),
    correo: document.getElementById('clienteCorreo').value.trim(),
    telefono: document.getElementById('clienteTelefono').value.trim(),
  };
  try {
    if (id) {
      await fetchJson(`${ENDPOINTS.clientes}/${id}`, { method: 'PUT', body: payload });
      showAlert('Cliente actualizado correctamente.', 'success');
    } else {
      await fetchJson(ENDPOINTS.clientes, { method: 'POST', body: payload });
      showAlert('Cliente guardado correctamente.', 'success');
    }
    resetClienteForm();
    await listClientes();
  } catch (error) {
    showAlert(`Error al guardar cliente: ${error.message}`, 'danger');
  }
}

function resetClienteForm() {
  document.getElementById('clienteId').value = '';
  resetForm(elements.clienteForm);
}

async function handleEmpleadoSubmit(event) {
  event.preventDefault();
  const form = forms.empleadoForm;
  if (!validateForm(form)) return;
  const id = form.querySelector('#empleadoId').value;
  const payload = {
    nombre: form.querySelector('#empleadoNombre').value.trim(),
    cargo: form.querySelector('#empleadoCargo').value.trim(),
    correo: form.querySelector('#empleadoCorreo').value.trim(),
    perfil: { id: Number(form.querySelector('#empleadoPerfil').value) },
  };
  try {
    if (id) {
      await fetchJson(`${ENDPOINTS.empleados}/${id}`, { method: 'PUT', body: payload });
      showAlert('Empleado actualizado correctamente.', 'success');
    } else {
      await fetchJson(ENDPOINTS.empleados, { method: 'POST', body: payload });
      showAlert('Empleado creado correctamente.', 'success');
    }
    closeModal('empleado');
    await listEmpleados();
  } catch (error) {
    showAlert(`Error al guardar empleado: ${error.message}`, 'danger');
  }
}

async function handlePerfilSubmit(event) {
  event.preventDefault();
  const form = forms.perfilForm;
  if (!validateForm(form)) return;
  const id = form.querySelector('#perfilId').value;
  const payload = {
    bio: form.querySelector('#perfilBio').value.trim(),
    especialidad: form.querySelector('#perfilEspecialidad').value.trim(),
    nivel: form.querySelector('#perfilNivel').value.trim(),
  };
  try {
    if (id) {
      await fetchJson(`${ENDPOINTS.perfiles}/${id}`, { method: 'PUT', body: payload });
      showAlert('Perfil actualizado correctamente.', 'success');
    } else {
      await fetchJson(ENDPOINTS.perfiles, { method: 'POST', body: payload });
      showAlert('Perfil creado correctamente.', 'success');
    }
    closeModal('perfil');
    await listPerfiles();
  } catch (error) {
    showAlert(`Error al guardar perfil: ${error.message}`, 'danger');
  }
}

async function handleProyectoSubmit(event) {
  event.preventDefault();
  const form = forms.proyectoForm;
  if (!validateForm(form)) return;
  const id = form.querySelector('#proyectoId').value;
  const empleadoIds = Array.from(selectElements.proyectoEmpleados.selectedOptions).map((option) => Number(option.value));
  const payload = {
    nombre: form.querySelector('#proyectoNombre').value.trim(),
    descripcion: form.querySelector('#proyectoDescripcion').value.trim(),
    fechaInicio: form.querySelector('#proyectoFecha').value,
    presupuesto: Number(form.querySelector('#proyectoPresupuesto').value),
    cliente: { id: Number(form.querySelector('#proyectoCliente').value) },
    empleados: empleadoIds.map((idEmpleado) => ({ id: idEmpleado })),
  };
  try {
    if (id) {
      await fetchJson(`${ENDPOINTS.proyectos}/${id}`, { method: 'PUT', body: payload });
      showAlert('Proyecto actualizado correctamente.', 'success');
    } else {
      await fetchJson(ENDPOINTS.proyectos, { method: 'POST', body: payload });
      showAlert('Proyecto creado correctamente.', 'success');
    }
    closeModal('proyecto');
    await listProyectos();
  } catch (error) {
    showAlert(`Error al guardar proyecto: ${error.message}`, 'danger');
  }
}

async function downloadReport() {
  try {
    showLoader();
    const response = await fetch(ENDPOINTS.reportes, {
      method: 'GET',
    });
    if (!response.ok) {
      throw new Error('No se pudo descargar el reporte.');
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'reporte-proyectos.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showAlert('Reporte descargado correctamente.', 'success');
  } catch (error) {
    showAlert(`Error al descargar reporte: ${error.message}`, 'danger');
  } finally {
    hideLoader();
  }
}

function populateClienteOptions(clientes) {
  if (!Array.isArray(clientes)) return;
  const select = selectElements.proyectoCliente;
  select.innerHTML = '<option value="">Selecciona un cliente</option>';
  clientes.forEach((cliente) => {
    const id = String(cliente.id ?? cliente.idCliente ?? '');
    if (id) {
      const option = document.createElement('option');
      option.value = id;
      option.textContent = cliente.nombre || cliente.nombreCliente || `Cliente ${id}`;
      select.appendChild(option);
    }
  });
}

function populateEmpleadoOptions(empleados) {
  const select = selectElements.proyectoEmpleados;
  select.innerHTML = '';
  if (!Array.isArray(empleados)) return;
  empleados.forEach((empleado) => {
    const id = String(empleado.id ?? '');
    if (id) {
      const option = document.createElement('option');
      option.value = id;
      option.textContent = empleado.nombre || `Empleado ${id}`;
      select.appendChild(option);
    }
  });
}

function populatePerfilOptions(perfiles) {
  const select = selectElements.empleadoPerfil;
  select.innerHTML = '<option value="">Selecciona un perfil</option>';
  if (!Array.isArray(perfiles)) return;
  perfiles.forEach((perfil) => {
    const option = document.createElement('option');
    option.value = perfil.id ?? '';
    option.textContent = perfil.especialidad || `Perfil ${perfil.id}`;
    select.appendChild(option);
  });
}

async function searchClientes() {
  const query = elements.clienteSearch.value.trim();
  await listClientes(query);
}

function initialize() {
  setupListeners();
  switchAuthForm(true);
  if (state.username) {
    elements.loginView.classList.add('d-none');
    elements.mainView.classList.remove('d-none');
    updateLayout();
  }
}

window.addEventListener('load', () => {
  hideLoader();
  const fallbackLoader = document.getElementById('loader');
  if (fallbackLoader) {
    fallbackLoader.style.display = 'none';
  }
});

window.addEventListener('error', () => {
  hideLoader();
});

window.addEventListener('unhandledrejection', (event) => {
  hideLoader();
  showAlert(`Error inesperado: ${event.reason?.message || event.reason}`, 'danger');
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize);
} else {
  initialize();
}
