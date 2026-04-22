document.addEventListener('DOMContentLoaded', () => {
    const API_URL = '/api/activos';
    let cachedActivosData = [];
    
    async function fetchRenderReports() {
        try {
            const res = await fetch(API_URL);
            if (!res.ok) throw new Error('Error al obtener datos');
            const data = await res.json();
            cachedActivosData = data;
            generateReports(data);
            setupSearch();
        } catch (error) {
            console.error('Error fetching data for reports:', error);
        }
    }

    function generateReports(activosData) {
        let optimos = 0, riesgo = 0, obsoletos = 0;
        let pBIMetrics = {
            'Estado Final': { optimo: 0, riesg: 0, obsoleto: 0 },
            'Procesador': { vigente: 0, evaluacion: 0, obsoleto: 0, revisar: 0 },
            'SO': { optimo: 0, riesgo: 0, revisar: 0 },
            'RAM': { baja: 0, media: 0, alta: 0, muyAlta: 0 }
        };

        activosData.forEach(a => {
            // Evaluacion de DAX: Estado Final
            const est = a.estado_equipo_final;
            if (est === 'Óptimo') optimos++;
            else if (est === 'En Riesgo') riesgo++;
            else obsoletos++;
            
            // Evaluacion procesador
            const proc = a.rango_obsolescencia_procesador || 'Revisar';
            if (proc === 'Vigente') pBIMetrics.Procesador.vigente++;
            else if (proc === 'En evaluación') pBIMetrics.Procesador.evaluacion++;
            else if (proc === 'Obsoleto') pBIMetrics.Procesador.obsoleto++;
            else pBIMetrics.Procesador.revisar++;
            
            // Evaluacion SO
            const so = a.estado_so_texto || 'Revisar';
            if (so === 'Óptimo') pBIMetrics.SO.optimo++;
            else if (so === 'En riesgo') pBIMetrics.SO.riesgo++;
            else pBIMetrics.SO.revisar++;
            
            // Evaluacion RAM
            const ram = a.rango_ram || 'Baja';
            if (ram === 'Baja') pBIMetrics.RAM.baja++;
            else if (ram === 'Media') pBIMetrics.RAM.media++;
            else if (ram === 'Alta') pBIMetrics.RAM.alta++;
            else pBIMetrics.RAM.muyAlta++;
        });
        
        document.getElementById('rep-total').textContent = activosData.length;
        document.getElementById('rep-optimos').textContent = optimos;
        document.getElementById('rep-riesgo').textContent = riesgo;
        document.getElementById('rep-obsoletos').textContent = obsoletos;
        
        // Render table first in case Chart is blocked
        renderTableSalud(activosData);
        
        if (typeof Chart === 'undefined') {
            console.error('Chart.js no cargó. Revisa tu conexión a internet o el proxy.');
            return;
        }
        
        Chart.defaults.color = '#4b5563';
        Chart.defaults.font.family = "'Inter', sans-serif";
        
        renderChart('estadoChart', 'doughnut', 
            ['Óptimo', 'En Riesgo', 'Obsoleto'], 
            [optimos, riesgo, obsoletos], 
            ['#62A420', '#f59e0b', '#dc2626'] // Light green, amber, red
        );
        
        renderChart('dependenciaChart', 'bar', 
            ['Vigente', 'En evaluación', 'Obsoleto', 'Revisar'], 
            [pBIMetrics.Procesador.vigente, pBIMetrics.Procesador.evaluacion, pBIMetrics.Procesador.obsoleto, pBIMetrics.Procesador.revisar], 
            '#0F6B32' // Institutional green
        );
        
        renderChart('soChart', 'pie', 
            ['Óptimo', 'En Riesgo', 'Revisar'], 
            [pBIMetrics.SO.optimo, pBIMetrics.SO.riesgo, pBIMetrics.SO.revisar], 
            ['#62A420', '#f59e0b', '#dc2626']
        );
        
        renderChart('ramChart', 'bar', 
            ['Baja (<8)', 'Media (8-16)', 'Alta (16-32)', 'Muy Alta (>32)'], 
            [pBIMetrics.RAM.baja, pBIMetrics.RAM.media, pBIMetrics.RAM.alta, pBIMetrics.RAM.muyAlta], 
            ['#0F6B32', '#0F6B32', '#0F6B32', '#0F6B32']
        );
    }
    
    function setupSearch() {
        const searchInput = document.getElementById('searchInputSalud');
        if (!searchInput) return;
        
        searchInput.addEventListener('input', (e) => {
            const val = e.target.value.toLowerCase();
            const filtered = cachedActivosData.filter(a => 
                (a.service_tag && a.service_tag.toLowerCase().includes(val)) || 
                (a.usuario && a.usuario.toLowerCase().includes(val)) ||
                (a.estado_equipo_final && a.estado_equipo_final.toLowerCase().includes(val))
            );
            renderTableSalud(filtered);
        });
    }
    
    function renderTableSalud(activosData) {
        const tb = document.getElementById('saludTbody');
        if(!tb) return;
        
        tb.innerHTML = '';
        activosData.forEach(a => {
            const tr = document.createElement('tr');
            
            let colorStatus = '#dc2626';
            if (a.estado_equipo_final === 'Óptimo') colorStatus = '#62A420';
            else if (a.estado_equipo_final === 'En Riesgo') colorStatus = '#f59e0b';
            
            tr.innerHTML = `
                <td><strong>${a.service_tag}</strong></td>
                <td>${a.usuario || '-'}</td>
                <td>${a.total_calificacion} / 15</td>
                <td><span style="padding: 4px 8px; border-radius: 4px; font-size: 0.8rem; background: ${colorStatus}; color: white; font-weight: 600;">${a.estado_equipo_final}</span></td>
                <td style="font-size: 0.8rem; color: #4b5563;">
                    Proc: ${a.rango_obsolescencia_procesador}<br>
                    Disco: ${a.rango_disco}<br>
                    RAM: ${a.rango_ram}<br>
                    Edad: ${a.antiguedad} años (${a.rango_obsolescencia_antiguedad})
                </td>
            `;
            tb.appendChild(tr);
        });
    }
    
    function renderChart(id, type, labels, data, colors) {
        const el = document.getElementById(id);
        if(!el) return;
        const ctx = el.getContext('2d');
        if(chartInstances[id]) { chartInstances[id].destroy(); }
        
        const config = {
            type: type,
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: colors,
                    borderRadius: type === 'bar' ? 4 : 0,
                    borderWidth: type === 'doughnut' || type === 'pie' ? 2 : 0,
                    borderColor: '#1e293b'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: type !== 'bar',
                        position: 'right'
                    }
                }
            }
        };
        
        if(type === 'doughnut') {
            config.options.cutout = '70%'; 
        }
        
        chartInstances[id] = new Chart(ctx, config);
    }

    fetchRenderReports();
});
