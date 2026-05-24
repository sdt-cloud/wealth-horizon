/* ==========================================================================
   INTERACTIVE WEALTH HORIZON - CORE SIMULATOR & CUSTOM SVG CHART ENGINE
   ========================================================================== */

// --- State Management ---
const state = {
    initialCapital: 50000,
    monthlySavings: 2500,
    annualReturn: 24,
    timeHorizon: 15,
    activeScenarios: new Set(),
    scenarios: [] // loaded dynamically from localStorage or defaults
};

// Initial Default Scenarios list
const defaultScenarios = [
    { id: "coffee", icon: "☕", title: "1 Kahve Az İçseydim", dailySavings: 150 },
    { id: "smoking", icon: "🚭", title: "Sigarayı Bıraksaydım", dailySavings: 200 },
    { id: "eating-out", icon: "🍔", title: "Dışarıda Yemeyi Azaltsaydım", dailySavings: 300 },
    { id: "subscriptions", icon: "📺", title: "Abonelikleri İptal Etseydim", dailySavings: 50 }
];

// --- DOM Elements ---
const inputs = {
    initialCapital: document.getElementById('initial-capital'),
    monthlySavings: document.getElementById('monthly-savings'),
    annualReturn: document.getElementById('annual-return'),
    timeHorizon: document.getElementById('time-horizon')
};

const numInputs = {
    initialCapital: document.getElementById('num-initial-capital'),
    monthlySavings: document.getElementById('num-monthly-savings'),
    annualReturn: document.getElementById('num-annual-return'),
    timeHorizon: document.getElementById('num-time-horizon')
};

const metrics = {
    totalInvested: document.getElementById('metric-total-invested'),
    totalInterest: document.getElementById('metric-total-interest'),
    netWorth: document.getElementById('metric-net-worth'),
    scenariosSavings: document.getElementById('total-scenarios-savings'),
    leverageText: document.getElementById('savings-leverage-text'),
    legendScenarioItem: document.querySelector('.scenario-legend-item'),
    scenariosList: document.getElementById('scenarios-list')
};

const chartElements = {
    svg: document.getElementById('interactive-chart'),
    container: document.getElementById('svg-chart-container'),
    tooltip: document.getElementById('chart-tooltip'),
    tooltipYear: document.getElementById('tooltip-year'),
    tooltipBase: document.getElementById('tooltip-base'),
    tooltipCompound: document.getElementById('tooltip-compound'),
    tooltipBonus: document.getElementById('tooltip-bonus'),
    tooltipBonusRow: document.querySelector('.tooltip-bonus-row')
};

// Modal Elements
const modal = {
    overlay: document.getElementById('scenario-modal'),
    form: document.getElementById('scenario-form'),
    id: document.getElementById('edit-scenario-id'),
    emoji: document.getElementById('sc-emoji'),
    title: document.getElementById('sc-title'),
    savings: document.getElementById('sc-savings'),
    titleText: document.getElementById('modal-title'),
    closeBtn: document.getElementById('modal-close'),
    cancelBtn: document.getElementById('btn-modal-cancel'),
    presets: document.getElementById('emoji-presets')
};

// --- Helper Functions ---

/**
 * Custom Turkish Lira Formatter
 * Formats large values compactly (e.g. ₺1,20 Mn for Milyon, ₺450 B for Bin)
 */
function formatLira(value, compact = false) {
    if (value === undefined || isNaN(value)) return "₺0";
    
    if (compact) {
        if (value >= 1e9) {
            return `₺${(value / 1e9).toFixed(2).replace('.', ',')} Mr`; // Milyar
        } else if (value >= 1e6) {
            return `₺${(value / 1e6).toFixed(2).replace('.', ',')} Mn`; // Milyon
        } else if (value >= 1e3) {
            return `₺${(value / 1e3).toFixed(0)} B`; // Bin
        }
        return `₺${Math.round(value)}`;
    }
    
    return new Intl.NumberFormat('tr-TR', {
        style: 'currency',
        currency: 'TRY',
        maximumFractionDigits: 0
    }).format(value);
}

// --- Dynamic Scenario CRUD Handlers ---

/**
 * Load scenarios from localStorage or default static database
 */
function loadScenarios() {
    const saved = localStorage.getItem('wh_scenarios');
    if (saved) {
        try {
            state.scenarios = JSON.parse(saved);
        } catch (e) {
            state.scenarios = [...defaultScenarios];
        }
    } else {
        state.scenarios = [...defaultScenarios];
    }
}

/**
 * Save scenarios to localStorage
 */
function saveScenarios() {
    localStorage.setItem('wh_scenarios', JSON.stringify(state.scenarios));
}

/**
 * Open Modal Dialog
 */
function openModal(scenarioId = null) {
    if (scenarioId) {
        // Edit Mode
        const sc = state.scenarios.find(s => s.id === scenarioId);
        if (!sc) return;
        modal.id.value = sc.id;
        modal.emoji.value = sc.icon;
        modal.title.value = sc.title;
        modal.savings.value = sc.dailySavings;
        modal.titleText.textContent = "SENARYOYU DÜZENLE";
    } else {
        // Create Mode
        modal.id.value = "";
        modal.emoji.value = "☕";
        modal.title.value = "";
        modal.savings.value = "";
        modal.titleText.textContent = "YENİ SENARYO EKLE";
    }
    modal.overlay.classList.remove('hidden');
}

/**
 * Close Modal Dialog
 */
function closeModal() {
    modal.overlay.classList.add('hidden');
    modal.form.reset();
}

/**
 * Delete Scenario
 */
function deleteScenario(id) {
    if (confirm("Bu tasarruf senaryosunu sistemden silmek istediğinize emin misiniz?")) {
        state.scenarios = state.scenarios.filter(s => s.id !== id);
        state.activeScenarios.delete(id); // remove from selected
        saveScenarios();
        renderScenarios();
        recalculateAndRender();
    }
}

/**
 * Render Scenarios Cards inside Grid View
 */
function renderScenarios() {
    metrics.scenariosList.innerHTML = "";
    
    state.scenarios.forEach(sc => {
        const card = document.createElement('div');
        const isActive = state.activeScenarios.has(sc.id);
        card.className = `scenario-card ${isActive ? 'active' : ''}`;
        card.setAttribute('data-name', sc.id);
        card.setAttribute('data-savings', sc.dailySavings);
        
        card.innerHTML = `
            <div class="card-glow"></div>
            <div class="card-icon">${sc.icon}</div>
            <div class="card-details">
                <h3>${sc.title}</h3>
                <p class="savings-amount">+ ${formatLira(sc.dailySavings)} / Günlük</p>
                <p class="monthly-bonus">Aylık: ${formatLira(sc.dailySavings * 30)} tasarruf</p>
            </div>
            <div class="card-checkbox"></div>
            
            <!-- Hover action controls -->
            <div class="card-actions-overlay">
                <div class="action-btn btn-edit" title="Düzenle">⚙️</div>
                <div class="action-btn btn-delete" title="Sil">🗑️</div>
            </div>
        `;
        
        // Card Selection click logic (ignoring action overlay buttons)
        card.addEventListener('click', (e) => {
            if (e.target.closest('.card-actions-overlay')) return;
            handleScenarioToggle(card);
        });
        
        // Edit Action
        card.querySelector('.btn-edit').addEventListener('click', (e) => {
            e.stopPropagation();
            openModal(sc.id);
        });
        
        // Delete Action
        card.querySelector('.btn-delete').addEventListener('click', (e) => {
            e.stopPropagation();
            deleteScenario(sc.id);
        });
        
        metrics.scenariosList.appendChild(card);
    });
    
    // Append "+ Add New Scenario" Card at the end
    const addCard = document.createElement('div');
    addCard.className = 'add-scenario-card';
    addCard.innerHTML = `
        <span class="add-scenario-icon">➕</span>
        <span>Yeni Senaryo Ekle</span>
    `;
    addCard.addEventListener('click', () => openModal(null));
    metrics.scenariosList.appendChild(addCard);
}

// --- Calculation Logic ---

/**
 * Calculates compound interest month by month
 */
function runSimulation() {
    const initial = state.initialCapital;
    const coreMonthly = state.monthlySavings;
    const rate = state.annualReturn;
    const years = state.timeHorizon;
    const totalMonths = years * 12;
    const monthlyRate = (rate / 100) / 12;
    
    // Calculate custom scenario savings
    let bonusMonthly = 0;
    state.activeScenarios.forEach(id => {
        const sc = state.scenarios.find(s => s.id === id);
        if (sc) {
            bonusMonthly += sc.dailySavings * 30;
        }
    });

    const baseData = [];      // Under the mattress (no compounding)
    const compoundData = [];  // Normal compound growth
    const scenarioData = [];  // Compound growth + scenario savings

    let currentCompound = initial;
    let currentScenario = initial;
    let currentBase = initial;

    // Month 0
    baseData.push({ month: 0, year: 0, val: initial });
    compoundData.push({ month: 0, year: 0, val: initial });
    scenarioData.push({ month: 0, year: 0, val: initial });

    for (let m = 1; m <= totalMonths; m++) {
        const yearFraction = m / 12;
        
        // Base Case (No interest, just linear addition of core monthly savings)
        currentBase += coreMonthly;
        baseData.push({ month: m, year: yearFraction, val: currentBase });

        // Compound Case
        currentCompound = currentCompound * (1 + monthlyRate) + coreMonthly;
        compoundData.push({ month: m, year: yearFraction, val: currentCompound });

        // Scenario Case
        currentScenario = currentScenario * (1 + monthlyRate) + (coreMonthly + bonusMonthly);
        scenarioData.push({ month: m, year: yearFraction, val: currentScenario });
    }

    const finalBase = baseData[baseData.length - 1].val;
    const finalCompound = compoundData[compoundData.length - 1].val;
    const finalScenario = scenarioData[scenarioData.length - 1].val;

    return {
        baseData,
        compoundData,
        scenarioData,
        summary: {
            totalInvested: finalBase,
            compoundInterestEarned: finalCompound - finalBase,
            compoundNetWorth: finalCompound,
            scenarioNetWorth: finalScenario,
            scenarioSavingsAdded: bonusMonthly,
            scenarioTotalAdded: (coreMonthly + bonusMonthly) * totalMonths
        }
    };
}

// --- Custom SVG Graph Engine ---

let activeSimulation = null; // Store simulation data for hover tooltip usage

function renderChart() {
    const width = chartElements.container.clientWidth || 600;
    const height = chartElements.container.clientHeight || 350;
    
    // Set SVG sizing
    chartElements.svg.setAttribute("width", width);
    chartElements.svg.setAttribute("height", height);
    chartElements.svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    
    // Simulation data
    const sim = runSimulation();
    activeSimulation = sim; // cache for hover tooltip
    
    // Clear SVG
    chartElements.svg.innerHTML = "";
    
    // Margins inside SVG viewport
    const padding = { top: 25, right: 25, bottom: 40, left: 65 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    
    // Find maximum Y value across all active series to set scale
    const hasScenarios = state.activeScenarios.size > 0;
    const maxVal = hasScenarios ? sim.scenarioData[sim.scenarioData.length - 1].val : sim.compoundData[sim.compoundData.length - 1].val;
    const minVal = 0;
    
    // Helper coordinate conversion functions
    const getX = (year) => padding.left + (year / state.timeHorizon) * chartWidth;
    const getY = (val) => padding.top + chartHeight - ((val - minVal) / (maxVal - minVal)) * chartHeight;
    
    // 1. Draw Grid Lines (Y-axis grid lines & values)
    const yGridCount = 5;
    for (let i = 0; i <= yGridCount; i++) {
        const val = minVal + (maxVal - minVal) * (i / yGridCount);
        const y = getY(val);
        
        // Grid Line
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", padding.left);
        line.setAttribute("y1", y);
        line.setAttribute("x2", width - padding.right);
        line.setAttribute("y2", y);
        line.setAttribute("class", "chart-grid-line");
        chartElements.svg.appendChild(line);
        
        // Axis label text
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", padding.left - 8);
        text.setAttribute("y", y + 4);
        text.setAttribute("text-anchor", "end");
        text.setAttribute("class", "chart-axis-text");
        text.textContent = formatLira(val, true);
        chartElements.svg.appendChild(text);
    }
    
    // 2. Draw X-axis grid lines (years)
    const xGridCount = Math.min(state.timeHorizon, 10);
    const xStep = Math.max(1, Math.round(state.timeHorizon / xGridCount));
    for (let yVal = 0; yVal <= state.timeHorizon; yVal += xStep) {
        const x = getX(yVal);
        
        // Grid line
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", x);
        line.setAttribute("y1", padding.top);
        line.setAttribute("x2", x);
        line.setAttribute("y2", height - padding.bottom);
        line.setAttribute("class", "chart-grid-line");
        chartElements.svg.appendChild(line);
        
        // Axis label
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", x);
        text.setAttribute("y", height - padding.bottom + 18);
        text.setAttribute("text-anchor", "middle");
        text.setAttribute("class", "chart-axis-text");
        text.textContent = `${yVal} Yıl`;
        chartElements.svg.appendChild(text);
    }
    
    // 3. Draw Axis Lines
    const xAxis = document.createElementNS("http://www.w3.org/2000/svg", "line");
    xAxis.setAttribute("x1", padding.left);
    xAxis.setAttribute("y1", height - padding.bottom);
    xAxis.setAttribute("x2", width - padding.right);
    xAxis.setAttribute("y2", height - padding.bottom);
    xAxis.setAttribute("class", "chart-axis-line");
    chartElements.svg.appendChild(xAxis);
    
    const yAxis = document.createElementNS("http://www.w3.org/2000/svg", "line");
    yAxis.setAttribute("x1", padding.left);
    yAxis.setAttribute("y1", padding.top);
    yAxis.setAttribute("x2", padding.left);
    yAxis.setAttribute("y2", height - padding.bottom);
    yAxis.setAttribute("class", "chart-axis-line");
    chartElements.svg.appendChild(yAxis);
    
    // 4. Generate Path Data Points
    const generatePathString = (data) => {
        let pathStr = "";
        data.forEach((p, idx) => {
            const x = getX(p.year);
            const y = getY(p.val);
            if (idx === 0) {
                pathStr += `M ${x} ${y}`;
            } else {
                pathStr += ` L ${x} ${y}`;
            }
        });
        return pathStr;
    };
    
    // Render Base Case Path
    const basePath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    basePath.setAttribute("d", generatePathString(sim.baseData));
    basePath.setAttribute("class", "chart-path-base");
    chartElements.svg.appendChild(basePath);
    
    // Render Compound Area Fill (underneath line)
    const compoundPathStr = generatePathString(sim.compoundData);
    const compoundArea = document.createElementNS("http://www.w3.org/2000/svg", "path");
    compoundArea.setAttribute("d", `${compoundPathStr} L ${getX(state.timeHorizon)} ${height - padding.bottom} L ${getX(0)} ${height - padding.bottom} Z`);
    compoundArea.setAttribute("fill", "url(#compound-gradient)");
    compoundArea.setAttribute("opacity", hasScenarios ? "0.2" : "0.35");
    chartElements.svg.appendChild(compoundArea);
    
    // Create compound area linear gradient inside defs dynamically
    let defs = chartElements.svg.querySelector("defs");
    if (!defs) {
        defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
        chartElements.svg.appendChild(defs);
    }
    
    const compoundGrad = document.createElementNS("http://www.w3.org/2000/svg", "linearGradient");
    compoundGrad.setAttribute("id", "compound-gradient");
    compoundGrad.setAttribute("x1", "0%");
    compoundGrad.setAttribute("y1", "0%");
    compoundGrad.setAttribute("x2", "0%");
    compoundGrad.setAttribute("y2", "100%");
    compoundGrad.innerHTML = `
        <stop offset="0%" stop-color="var(--neon-green)" stop-opacity="0.3"/>
        <stop offset="100%" stop-color="var(--neon-green)" stop-opacity="0.0"/>
    `;
    defs.appendChild(compoundGrad);
    
    // Render Compound Case Path
    const compoundPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    compoundPath.setAttribute("d", compoundPathStr);
    compoundPath.setAttribute("class", "chart-path-compound");
    chartElements.svg.appendChild(compoundPath);
    
    // Render Scenario Area & Path if active
    if (hasScenarios) {
        const scenarioPathStr = generatePathString(sim.scenarioData);
        
        // Scenario Area Fill
        const scenarioArea = document.createElementNS("http://www.w3.org/2000/svg", "path");
        scenarioArea.setAttribute("d", `${scenarioPathStr} L ${getX(state.timeHorizon)} ${height - padding.bottom} L ${getX(0)} ${height - padding.bottom} Z`);
        scenarioArea.setAttribute("fill", "url(#scenario-gradient)");
        scenarioArea.setAttribute("opacity", "0.35");
        chartElements.svg.appendChild(scenarioArea);
        
        const scenarioGrad = document.createElementNS("http://www.w3.org/2000/svg", "linearGradient");
        scenarioGrad.setAttribute("id", "scenario-gradient");
        scenarioGrad.setAttribute("x1", "0%");
        scenarioGrad.setAttribute("y1", "0%");
        scenarioGrad.setAttribute("x2", "0%");
        scenarioGrad.setAttribute("y2", "100%");
        scenarioGrad.innerHTML = `
            <stop offset="0%" stop-color="var(--neon-pink)" stop-opacity="0.3"/>
            <stop offset="100%" stop-color="var(--neon-pink)" stop-opacity="0.0"/>
        `;
        defs.appendChild(scenarioGrad);
        
        // Scenario Line Path
        const scenarioPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
        scenarioPath.setAttribute("d", scenarioPathStr);
        scenarioPath.setAttribute("class", "chart-path-scenario");
        chartElements.svg.appendChild(scenarioPath);
    }
    
    // 5. Draw Hidden Interactive Telemetry Elements (will display on hover)
    // Vertical laser tracker line
    const hoverLaser = document.createElementNS("http://www.w3.org/2000/svg", "line");
    hoverLaser.setAttribute("x1", 0);
    hoverLaser.setAttribute("y1", padding.top);
    hoverLaser.setAttribute("x2", 0);
    hoverLaser.setAttribute("y2", height - padding.bottom);
    hoverLaser.setAttribute("class", "chart-hover-laser hidden");
    chartElements.svg.appendChild(hoverLaser);
    
    // Indicator Dots on lines
    const baseDot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    baseDot.setAttribute("class", "chart-interactive-dot dot-base hidden");
    chartElements.svg.appendChild(baseDot);
    
    const compoundDot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    compoundDot.setAttribute("class", "chart-interactive-dot dot-compound hidden");
    chartElements.svg.appendChild(compoundDot);
    
    const scenarioDot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    scenarioDot.setAttribute("class", "chart-interactive-dot dot-scenario hidden");
    chartElements.svg.appendChild(scenarioDot);
    
    // Invisible overlay rect for mouse tracking
    const trackerRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    trackerRect.setAttribute("x", padding.left);
    trackerRect.setAttribute("y", padding.top);
    trackerRect.setAttribute("width", chartWidth);
    trackerRect.setAttribute("height", chartHeight);
    trackerRect.setAttribute("fill", "transparent");
    trackerRect.setAttribute("style", "cursor: crosshair;");
    chartElements.svg.appendChild(trackerRect);
    
    // --- Mouse Move Hover Logic ---
    trackerRect.addEventListener('mousemove', (e) => {
        const rect = chartElements.svg.getBoundingClientRect();
        const mouseX = e.clientX - rect.left - padding.left;
        
        if (mouseX < 0 || mouseX > chartWidth) return;
        
        // Calculate the corresponding month in the simulation array
        const ratio = mouseX / chartWidth;
        const totalMonths = state.timeHorizon * 12;
        const targetMonth = Math.min(totalMonths, Math.max(0, Math.round(ratio * totalMonths)));
        
        // Retrieve data points
        const basePoint = sim.baseData[targetMonth];
        const compoundPoint = sim.compoundData[targetMonth];
        const scenarioPoint = sim.scenarioData[targetMonth];
        
        // Position laser guide
        const xPos = getX(basePoint.year);
        hoverLaser.setAttribute("x1", xPos);
        hoverLaser.setAttribute("x2", xPos);
        hoverLaser.classList.remove('hidden');
        
        // Position dot markers
        baseDot.setAttribute("cx", xPos);
        baseDot.setAttribute("cy", getY(basePoint.val));
        baseDot.classList.remove('hidden');
        
        compoundDot.setAttribute("cx", xPos);
        compoundDot.setAttribute("cy", getY(compoundPoint.val));
        compoundDot.classList.remove('hidden');
        
        if (hasScenarios) {
            scenarioDot.setAttribute("cx", xPos);
            scenarioDot.setAttribute("cy", getY(scenarioPoint.val));
            scenarioDot.classList.remove('hidden');
        } else {
            scenarioDot.classList.add('hidden');
        }
        
        // Update Floating Tooltip contents & positioning
        const roundedYear = (targetMonth / 12).toFixed(1);
        chartElements.tooltipYear.textContent = `Yıl: ${roundedYear}`;
        chartElements.tooltipBase.textContent = formatLira(basePoint.val);
        chartElements.tooltipCompound.textContent = formatLira(compoundPoint.val);
        
        if (hasScenarios) {
            chartElements.tooltipBonus.textContent = formatLira(scenarioPoint.val);
            chartElements.tooltipBonusRow.classList.remove('hidden');
        } else {
            chartElements.tooltipBonusRow.classList.add('hidden');
        }
        
        // Position tooltip card dynamic offset relative to mouse
        const tooltipWidth = chartElements.tooltip.clientWidth;
        let tooltipX = e.clientX - rect.left + 15;
        let tooltipY = e.clientY - rect.top - 50;
        
        // Constrain coordinates inside SVG boundaries
        if (tooltipX + tooltipWidth > width) {
            tooltipX = e.clientX - rect.left - tooltipWidth - 15;
        }
        if (tooltipY < 10) {
            tooltipY = 10;
        }
        
        chartElements.tooltip.style.left = `${tooltipX}px`;
        chartElements.tooltip.style.top = `${tooltipY}px`;
        chartElements.tooltip.style.opacity = "1";
    });
    
    trackerRect.addEventListener('mouseleave', () => {
        hoverLaser.classList.add('hidden');
        baseDot.classList.add('hidden');
        compoundDot.classList.add('hidden');
        scenarioDot.classList.add('hidden');
        chartElements.tooltip.style.opacity = "0";
    });
    
    // Update Telemetry Panel Metrics
    updateMetrics(sim);
}

// --- Metrics & UI Updates ---

function updateMetrics(sim) {
    const hasScenarios = state.activeScenarios.size > 0;
    
    // Toggle metric numbers rising animation
    animateMetricChange(metrics.totalInvested, sim.summary.totalInvested);
    
    if (hasScenarios) {
        animateMetricChange(metrics.totalInterest, sim.summary.scenarioNetWorth - sim.summary.totalInvested);
        animateMetricChange(metrics.netWorth, sim.summary.scenarioNetWorth);
        metrics.legendScenarioItem.classList.remove('hidden');
    } else {
        animateMetricChange(metrics.totalInterest, sim.summary.compoundInterestEarned);
        animateMetricChange(metrics.netWorth, sim.summary.compoundNetWorth);
        metrics.legendScenarioItem.classList.add('hidden');
    }
}

/**
 * Animate metric text values changing gracefully
 */
function animateMetricChange(element, targetVal) {
    // Basic numerical count-up effect
    const duration = 200; // ms
    const startTime = performance.now();
    const startVal = parseFloat(element.getAttribute('data-val') || '0');
    
    element.setAttribute('data-val', targetVal);
    element.classList.add('updated');
    
    function update(time) {
        const elapsed = time - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // easeOutQuad
        const easeProgress = progress * (2 - progress);
        const currentVal = startVal + (targetVal - startVal) * easeProgress;
        
        element.textContent = formatLira(currentVal);
        
        if (progress < 1) {
            requestAnimationFrame(update);
        } else {
            element.textContent = formatLira(targetVal);
            setTimeout(() => {
                element.classList.remove('updated');
            }, 100);
        }
    }
    
    requestAnimationFrame(update);
}

// --- Event Handlers & Core Bindings ---

function syncInputsWithDisplays() {
    numInputs.initialCapital.value = state.initialCapital;
    numInputs.monthlySavings.value = state.monthlySavings;
    numInputs.annualReturn.value = state.annualReturn;
    numInputs.timeHorizon.value = state.timeHorizon;
}

function handleInputChange(e) {
    const id = e.target.id;
    const value = parseInt(e.target.value);
    
    if (id === 'initial-capital') state.initialCapital = value;
    if (id === 'monthly-savings') state.monthlySavings = value;
    if (id === 'annual-return') state.annualReturn = value;
    if (id === 'time-horizon') state.timeHorizon = value;
    
    syncInputsWithDisplays();
    renderChart();
}

function handleNumericInputChange(e) {
    const id = e.target.id;
    let value = parseInt(e.target.value);
    
    if (isNaN(value)) return; // ignore empty typing
    
    if (id === 'num-initial-capital') {
        value = Math.max(0, Math.min(1000000, value));
        state.initialCapital = value;
        inputs.initialCapital.value = value;
    }
    if (id === 'num-monthly-savings') {
        value = Math.max(100, Math.min(50000, value));
        state.monthlySavings = value;
        inputs.monthlySavings.value = value;
    }
    if (id === 'num-annual-return') {
        value = Math.max(1, Math.min(100, value));
        state.annualReturn = value;
        inputs.annualReturn.value = value;
    }
    if (id === 'num-time-horizon') {
        value = Math.max(1, Math.min(40, value));
        state.timeHorizon = value;
        inputs.timeHorizon.value = value;
    }
    
    renderChart();
}

function handleNumericInputBlur(e) {
    syncInputsWithDisplays(); // resets visual numbers to the constrained state
}


function handleScenarioToggle(card) {
    const id = card.getAttribute('data-name');
    
    if (state.activeScenarios.has(id)) {
        state.activeScenarios.delete(id);
        card.classList.remove('active');
    } else {
        state.activeScenarios.add(id);
        card.classList.add('active');
    }
    
    recalculateAndRender();
}

/**
 * Re-evaluates compound interest leveraging and updates text labels
 */
function recalculateAndRender() {
    let totalSavingsMonthly = 0;
    state.activeScenarios.forEach(activeId => {
        const sc = state.scenarios.find(s => s.id === activeId);
        if (sc) {
            totalSavingsMonthly += sc.dailySavings * 30;
        }
    });
    
    metrics.scenariosSavings.textContent = `${formatLira(totalSavingsMonthly)} / Aylık Ekstra`;
    
    if (state.activeScenarios.size > 0) {
        const multiplier = (totalSavingsMonthly / state.monthlySavings).toFixed(1);
        metrics.leverageText.innerHTML = `
            Seçtiğiniz kararlar ile aylık birikim gücünüzü <strong class="text-pink">%${(multiplier * 100).toFixed(0)} artırdınız</strong>. 
            Bileşik büyüme grafiğinde pembe çizgi ile tasarrufların yarattığı devasa farkı gözlemleyin!
        `;
    } else {
        metrics.leverageText.textContent = "Yukarıdaki kartlardan seçim yaparak bileşik büyüme kaldıraç etkisini görebilirsiniz.";
    }
    
    renderChart();
}

// --- Initialization ---

function init() {
    // 1. Initial State Load
    loadScenarios();
    renderScenarios();
    
    // 2. Initial Synchronisation
    syncInputsWithDisplays();
    
    // 3. Attach Input Event Listeners for Real-time morphing
    inputs.initialCapital.addEventListener('input', handleInputChange);
    inputs.monthlySavings.addEventListener('input', handleInputChange);
    inputs.annualReturn.addEventListener('input', handleInputChange);
    inputs.timeHorizon.addEventListener('input', handleInputChange);
    
    // Numeric keyboard input listeners
    numInputs.initialCapital.addEventListener('input', handleNumericInputChange);
    numInputs.monthlySavings.addEventListener('input', handleNumericInputChange);
    numInputs.annualReturn.addEventListener('input', handleNumericInputChange);
    numInputs.timeHorizon.addEventListener('input', handleNumericInputChange);

    numInputs.initialCapital.addEventListener('blur', handleNumericInputBlur);
    numInputs.monthlySavings.addEventListener('blur', handleNumericInputBlur);
    numInputs.annualReturn.addEventListener('blur', handleNumericInputBlur);
    numInputs.timeHorizon.addEventListener('blur', handleNumericInputBlur);
    
    // 4. Attach Preset Emojis Click Selectors inside Modal
    const presetEmojis = document.querySelectorAll('.preset-emoji');
    presetEmojis.forEach(preset => {
        preset.addEventListener('click', () => {
            modal.emoji.value = preset.textContent;
        });
    });
    
    // 5. Attach Modal Action listeners
    modal.closeBtn.addEventListener('click', closeModal);
    modal.cancelBtn.addEventListener('click', closeModal);
    
    // Modal Overlay Backdrop close
    modal.overlay.addEventListener('click', (e) => {
        if (e.target === modal.overlay) closeModal();
    });
    
    // Modal Submit CRUD save/edit handler
    modal.form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const id = modal.id.value;
        const icon = modal.emoji.value.trim() || "☕";
        const title = modal.title.value.trim();
        const dailySavings = parseInt(modal.savings.value);
        
        if (!title || isNaN(dailySavings) || dailySavings <= 0) return;
        
        if (id) {
            // Edit existing scenario in array
            const sc = state.scenarios.find(s => s.id === id);
            if (sc) {
                sc.icon = icon;
                sc.title = title;
                sc.dailySavings = dailySavings;
            }
        } else {
            // Create a brand new custom scenario
            const newId = `custom_sc_${Date.now()}`;
            state.scenarios.push({
                id: newId,
                icon,
                title,
                dailySavings
            });
        }
        
        // Sync & Redraw UI
        saveScenarios();
        closeModal();
        renderScenarios();
        recalculateAndRender();
    });
    
    // 6. Listen to window resizing to keep SVG graph fully responsive
    window.addEventListener('resize', renderChart);
    
    // 7. Initial Render
    renderChart();
}

// Kickstart when DOM content is fully loaded
document.addEventListener('DOMContentLoaded', init);
