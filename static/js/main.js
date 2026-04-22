document.addEventListener('DOMContentLoaded', () => {
    const API_URL = '/api/activos';
    
    // Elements
    const tbody = document.getElementById('activosTbody');
    const totalEquiposEl = document.getElementById('total-equipos');
    const searchInput = document.getElementById('searchInput');
    const btnAddNew = document.getElementById('btn-add-new');
    const formModal = document.getElementById('formModal');
    const closeModalBtn = document.getElementById('closeModal');
    const btnCancel = document.getElementById('btnCancel');
    const activoForm = document.getElementById('activoForm');
    const modalTitle = document.getElementById('modalTitle');
    const serviceTagInput = document.getElementById('service_tag');
    
    let activosData = [];
    let isEditing = false;
    
    // Fetch and bind data
    async function fetchActivos() {
        showLoading();
        try {
            const res = await fetch(API_URL);
            if (res.redirected) {
                window.location.href = res.url;
                return;
            }
            if (!res.ok) throw new Error('Error al obtener datos');
            activosData = await res.json();
            populateDropdownFilters();
            renderTable(activosData);
            updateStats();
        } catch (error) {
            console.error(error);
            Swal.fire({
                icon: 'error',
                title: 'Error de Conexión',
                text: 'No se pudieron cargar los datos de inventario.',
                background: '#1e293b',
                color: '#fff'
            });
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center">Error cargando datos</td></tr>';
        }
    }
    
    function showLoading() {
        let rows = '';
        for(let i=0; i<5; i++) {
            rows += `<tr>
                <td><div class="skeleton"></div></td>
                <td><div class="skeleton"></div></td>
                <td><div class="skeleton"></div></td>
                <td><div class="skeleton"></div></td>
                <td><div class="skeleton"></div></td>
                <td><div class="skeleton" style="width: 50px;"></div></td>
            </tr>`;
        }
        tbody.innerHTML = rows;
    }
    
    function renderTable(data) {
        tbody.innerHTML = '';
        if (data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#94a3b8;padding: 3rem;">No hay equipos registrados</td></tr>';
            return;
        }
        
        data.forEach(activo => {
            const tr = document.createElement('tr');
            
            let actionsHtml = '';
            if (window.userRole === 'admin') {
                actionsHtml = `
                    <button class="icon-btn edit-btn" data-id="${activo.service_tag}" title="Editar">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="icon-btn delete-btn" data-id="${activo.service_tag}" title="Eliminar">
                        <i class="fas fa-trash"></i>
                    </button>
                `;
            } else {
                actionsHtml = '<span style="color:#94a3b8;font-size:0.8rem">Solo lectura</span>';
            }
            
            tr.innerHTML = `
                <td><strong>${activo.service_tag}</strong></td>
                <td>${activo.placa_torre || '-'}</td>
                <td>${activo.usuario || '<span style="color:#64748b">Sin asignar</span>'}</td>
                <td>${activo.dependencia || '-'}</td>
                <td>${activo.modelo_equipo || '-'}</td>
                <td>${activo.sistema_operativo || '-'}</td>
                <td class="action-btns">
                    ${actionsHtml}
                </td>
            `;
            tbody.appendChild(tr);
        });
        
        // Add event listeners for edit and delete buttons
        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', () => openEditModal(btn.getAttribute('data-id')));
        });
        
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', () => deleteActivo(btn.getAttribute('data-id')));
        });
    }
    
    function updateStats() {
        totalEquiposEl.textContent = activosData.length;
    }
    
    // Filters and Search
    function populateDropdownFilters() {
        // Extract unique non-empty values
        const getUnique = (key) => [...new Set(activosData.map(a => a[key]).filter(Boolean))].sort();
        
        fillSelect('col_usuario', getUnique('usuario'), 'Todos');
        fillSelect('col_dependencia', getUnique('dependencia'), 'Todas');
        fillSelect('col_modelo_equipo', getUnique('modelo_equipo'), 'Todos');
        fillSelect('col_sistema_operativo', getUnique('sistema_operativo'), 'Todos');
    }

    function fillSelect(id, items, defaultText) {
        const sel = document.getElementById(id);
        if(!sel) return;
        const currentVal = sel.value;
        sel.innerHTML = `<option value="">${defaultText}</option>` + 
                        items.map(i => `<option value="${i}">${i}</option>`).join('');
        // Restore value if it still exists
        if(items.includes(currentVal)) sel.value = currentVal;
    }

    function applyFilters() {
        const textVal = searchInput.value.toLowerCase();
        
        const f_st = document.getElementById('col_service_tag')?.value.toLowerCase() || '';
        const f_pt = document.getElementById('col_placa_torre')?.value.toLowerCase() || '';
        // Dropdowns don't strictly need to be lowercase matching if they are exact drops, but lowercase is safer
        const f_us = document.getElementById('col_usuario')?.value.toLowerCase() || '';
        const f_de = document.getElementById('col_dependencia')?.value.toLowerCase() || '';
        const f_mo = document.getElementById('col_modelo_equipo')?.value.toLowerCase() || '';
        const f_so = document.getElementById('col_sistema_operativo')?.value.toLowerCase() || '';
        
        const filtered = activosData.filter(a => {
            const matchText = a.service_tag.toLowerCase().includes(textVal) || 
                              (a.placa_torre && a.placa_torre.toLowerCase().includes(textVal)) ||
                              (a.usuario && a.usuario.toLowerCase().includes(textVal)) ||
                              (a.dependencia && a.dependencia.toLowerCase().includes(textVal));
                              
            const mST = a.service_tag.toLowerCase().includes(f_st);
            const mPT = (a.placa_torre || '').toLowerCase().includes(f_pt);
            const mUS = (a.usuario || '').toLowerCase().includes(f_us);
            const mDE = (a.dependencia || '').toLowerCase().includes(f_de);
            const mMO = (a.modelo_equipo || '').toLowerCase().includes(f_mo);
            const mSO = (a.sistema_operativo || '').toLowerCase().includes(f_so);
            
            return matchText && mST && mPT && mUS && mDE && mMO && mSO;
        });
        renderTable(filtered);
    }

    searchInput.addEventListener('input', applyFilters);
    const colFilterSelects = document.querySelectorAll('.col-filter-select');
    colFilterSelects.forEach(inp => inp.addEventListener('change', applyFilters));
    document.getElementById('col_service_tag')?.addEventListener('input', applyFilters);
    document.getElementById('col_placa_torre')?.addEventListener('input', applyFilters);
    
    // Modal management
    function openModal() {
        formModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
    
    function closeModal() {
        formModal.classList.remove('active');
        document.body.style.overflow = 'auto';
        activoForm.reset();
        isEditing = false;
        serviceTagInput.readOnly = false;
        document.getElementById('placa_torre').readOnly = false;
        modalTitle.textContent = 'Nuevo Equipo';
    }
    
    if (btnAddNew) {
        btnAddNew.addEventListener('click', openModal);
    }
    closeModalBtn.addEventListener('click', closeModal);
    btnCancel.addEventListener('click', closeModal);
    
    formModal.addEventListener('click', (e) => {
        if (e.target === formModal) closeModal();
    });
    
    // Edit Activo
    function openEditModal(service_tag) {
        const activo = activosData.find(a => a.service_tag === service_tag);
        if (!activo) return;
        
        isEditing = true;
        modalTitle.textContent = 'Editar Equipo';
        
        // Populate form
        document.getElementById('service_tag').value = activo.service_tag;
        document.getElementById('service_tag').readOnly = true;
        document.getElementById('placa_torre').value = activo.placa_torre || '';
        document.getElementById('placa_torre').readOnly = true;
        document.getElementById('usuario').value = activo.usuario || '';
        document.getElementById('dependencia').value = activo.dependencia || '';
        document.getElementById('modelo_equipo').value = activo.modelo_equipo || '';
        document.getElementById('procesador').value = activo.procesador || '';
        document.getElementById('ram').value = activo.ram || '';
        document.getElementById('tipo_disco').value = activo.tipo_disco || '';
        document.getElementById('capacidad_disco').value = activo.capacidad_disco || '';
        document.getElementById('sistema_operativo').value = activo.sistema_operativo || '';
        document.getElementById('fecha_compra').value = activo.fecha_compra ? activo.fecha_compra.split('T')[0] : '';
        
        openModal();
    }
    
    // Delete Activo
    async function deleteActivo(service_tag) {
        const result = await Swal.fire({
            title: '¿Estás seguro?',
            text: `Se eliminará el equipo con Service Tag: ${service_tag}`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#3b82f6',
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar',
            background: '#1e293b',
            color: '#fff'
        });
        
        if (result.isConfirmed) {
            try {
                const res = await fetch(`${API_URL}/${service_tag}`, {
                    method: 'DELETE'
                });
                if (!res.ok) throw new Error('Error al eliminar');
                
                Swal.fire({
                    title: 'Eliminado',
                    text: 'El equipo ha sido eliminado permanentemente.',
                    icon: 'success',
                    background: '#1e293b',
                    color: '#fff',
                    timer: 1500,
                    showConfirmButton: false
                });
                fetchActivos();
            } catch (error) {
                Swal.fire({
                    icon: 'error',
                    title: 'Oops...',
                    text: 'Algo salió mal al eliminar!',
                    background: '#1e293b',
                    color: '#fff'
                });
            }
        }
    }
    
    // Save Activo
    activoForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = new FormData(activoForm);
        const data = Object.fromEntries(formData.entries());
        
        const url = isEditing ? `${API_URL}/${data.service_tag}` : API_URL;
        const method = isEditing ? 'PUT' : 'POST';
        
        try {
            const res = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });
            
            if (res.redirected) {
                window.location.href = res.url;
                return;
            }
            
            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.error || 'Error al guardar');
            }
            
            Swal.fire({
                title: 'Guardado',
                text: 'Los cambios han sido guardados exitosamente.',
                icon: 'success',
                background: '#1e293b',
                color: '#fff',
                timer: 1500,
                showConfirmButton: false
            });
            
            closeModal();
            fetchActivos();
        } catch (error) {
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: error.message,
                background: '#1e293b',
                color: '#fff'
            });
        }
    });
    
    // Initial fetch
    fetchActivos();
});
