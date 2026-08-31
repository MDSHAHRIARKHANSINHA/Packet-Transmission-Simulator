/* =====================================================
   PACKET TRANSMISSION SIMULATOR 2.0
===================================================== */


/* =====================================================
   GLOBAL VARIABLES
===================================================== */

let records = [];

let simulationRunning = false;

let simulationPaused = false;

let pauseResolvers = [];

let performanceData = [];

let experimentData = [];


/* =====================================================
   HELPER
===================================================== */

function $(id) {

    return document.getElementById(id);

}


/* =====================================================
   GET USER PARAMETERS
===================================================== */

function getParameters() {

    return {

        packetSize:
            Number($("packetSize").value) || 1,

        bandwidth:
            Number($("bandwidth").value) || 0.1,

        distance:
            Number($("distance").value) || 1,

        propagationSpeed:
            Number($("propagationSpeed").value) || 1,

        lossProbability:
            Number($("lossProbability").value) || 0,

        packetCount:
            Math.min(
                200,
                Math.max(
                    1,
                    Number($("packetCount").value) || 1
                )
            )

    };

}


/* =====================================================
   CALCULATE DELAYS
===================================================== */

function calculateDelays() {

    const p = getParameters();


    /*

        Packet Size:

        Bytes → Bits

    */

    const packetBits =
        p.packetSize * 8;


    /*

        Mbps → bits/sec

    */

    const bandwidthBits =
        p.bandwidth * 1000000;


    /*

        Transmission Delay

        Tt = Packet Size / Bandwidth

    */

    const transmissionSeconds =
        packetBits / bandwidthBits;


    const transmissionMs =
        transmissionSeconds * 1000;


    /*

        Propagation Delay

        Tp = Distance / Propagation Speed

    */

    const propagationSeconds =
        p.distance /
        p.propagationSpeed;


    const propagationMs =
        propagationSeconds * 1000;


    /*

        Total Delay

    */

    const totalMs =
        transmissionMs +
        propagationMs;


    return {

        transmission:
            transmissionMs,

        propagation:
            propagationMs,

        total:
            totalMs

    };

}


/* =====================================================
   UPDATE DELAY DISPLAY
===================================================== */

function updateDelayDisplay() {

    const delay =
        calculateDelays();


    $("transmissionDelay").textContent =
        delay.transmission.toFixed(3) +
        " ms";


    $("propagationDelay").textContent =
        delay.propagation.toFixed(3) +
        " ms";


    $("totalDelay").textContent =
        delay.total.toFixed(3) +
        " ms";


    updateParameters();

    updateDashboard();

}


/* =====================================================
   UPDATE PARAMETERS
===================================================== */

function updateParameters() {

    const p =
        getParameters();


    const scenario =
        $("scenario").value;


    const names = {

        normal:
            "Normal Network",

        congested:
            "Congested Network",

        latency:
            "High Latency",

        unstable:
            "Unstable Network"

    };


    $("dashboardScenario").textContent =
        names[scenario];


    $("parameterSummary").innerHTML = `

        <span>
            Packet: ${p.packetSize} B
        </span>

        <span>
            Bandwidth: ${p.bandwidth} Mbps
        </span>

        <span>
            Distance: ${p.distance} km
        </span>

        <span>
            Loss: ${p.lossProbability}%
        </span>

    `;

}


/* =====================================================
   DASHBOARD
===================================================== */

function updateDashboard() {

    const total =
        records.length;


    const delivered =
        records.filter(
            r => r.status === "DELIVERED"
        ).length;


    const lost =
        records.filter(
            r => r.status === "LOST"
        ).length;


    const lossRate =
        total > 0
            ? (lost / total) * 100
            : 0;


    const deliveryRate =
        total > 0
            ? (delivered / total) * 100
            : 0;


    const delay =
        calculateDelays();


    $("dashboardTotal").textContent =
        total;


    $("dashboardDelivered").textContent =
        delivered;


    $("dashboardLost").textContent =
        lost;


    $("dashboardLoss").textContent =
        lossRate.toFixed(1) + "%";


    $("dashboardDelay").textContent =
        delay.total.toFixed(3) +
        " ms";


    $("dashboardDelivery").textContent =
        deliveryRate.toFixed(1) +
        "%";


    /*

        Network health score

    */

    let score =
        100 -
        lossRate -
        Math.min(
            30,
            delay.total / 10
        );


    score =
        Math.max(
            0,
            score
        );


    $("healthProgress").style.width =
        score + "%";


    let health;


    if (score >= 80) {

        health = "EXCELLENT";

    }

    else if (score >= 55) {

        health = "MODERATE";

    }

    else {

        health = "POOR";

    }


    $("healthLabel").textContent =
        health;


    $("healthLabel").className =
        "health " +
        health.toLowerCase();


    /*

        Throughput

    */

    if (records.length > 0) {

        const p =
            getParameters();


        const deliveredBits =
            delivered *
            p.packetSize *
            8;


        const totalTimeSeconds =
            records.reduce(
                (sum, record) =>
                    sum + record.total,
                0
            ) / 1000;


        const throughput =
            totalTimeSeconds > 0
                ? deliveredBits /
                  totalTimeSeconds /
                  1000000
                : 0;


        $("throughput").textContent =
            throughput.toFixed(2) +
            " Mbps";

    }

    else {

        $("throughput").textContent =
            "0 Mbps";

    }


    drawPerformanceChart();

}


/* =====================================================
   SLEEP
===================================================== */

function sleep(ms) {

    return new Promise(
        resolve =>
            setTimeout(
                resolve,
                ms
            )
    );

}


/* =====================================================
   PAUSE CONTROL
===================================================== */

async function waitForResume() {

    while (simulationPaused) {

        await new Promise(
            resolve => {

                pauseResolvers.push(
                    resolve
                );

            }
        );

    }

}


/* =====================================================
   LOG
===================================================== */

function addLog(
    message,
    type = ""
) {

    const log =
        $("log");


    const entry =
        document.createElement(
            "p"
        );


    const time =
        new Date()
            .toLocaleTimeString();


    entry.textContent =
        `[${time}] ${message}`;


    if (type === "success") {

        entry.className =
            "success-log";

    }


    if (type === "warning") {

        entry.className =
            "warning-log";

    }


    log.appendChild(
        entry
    );


    log.scrollTop =
        log.scrollHeight;

}


/* =====================================================
   CREATE PACKET RECORD
===================================================== */

function createRecord(
    packetNumber,
    status
) {

    const p =
        getParameters();


    const delay =
        calculateDelays();


    const record = {

        id:
            "P-" +
            String(packetNumber)
                .padStart(3, "0"),

        size:
            p.packetSize,

        status:
            status,

        transmission:
            delay.transmission,

        propagation:
            status === "LOST"
                ? 0
                : delay.propagation,

        total:
            status === "LOST"
                ? delay.transmission
                : delay.total

    };


    records.push(
        record
    );


    performanceData.push(
        status === "LOST"
            ? 0
            : delay.total
    );


    renderPacketTable();

    updateDashboard();

}


/* =====================================================
   RENDER PACKET TABLE
===================================================== */

function renderPacketTable() {

    const table =
        $("packetTable");


    if (records.length === 0) {

        table.innerHTML = `

            <tr>

                <td
                    colspan="7"
                    class="empty">

                    No packet records yet.

                </td>

            </tr>

        `;

        return;

    }


    table.innerHTML =
        records.map(
            record => `

            <tr>

                <td>
                    <b>
                        ${record.id}
                    </b>
                </td>

                <td>
                    ${record.size} B
                </td>

                <td>
                    PC-01 → Router-01 → Server-01
                </td>

                <td>
                    ${record.transmission.toFixed(3)}
                    ms
                </td>

                <td>
                    ${record.propagation.toFixed(3)}
                    ms
                </td>

                <td>
                    ${record.total.toFixed(3)}
                    ms
                </td>

                <td
                    class="${
                        record.status === "LOST"
                        ? "status-lost"
                        : "status-delivered"
                    }">

                    ${
                        record.status === "LOST"
                        ? "⚠ LOST"
                        : "✓ DELIVERED"
                    }

                </td>

            </tr>

        `
        ).join("");

}


/* =====================================================
   ANIMATE PACKET
===================================================== */

function animatePacket(
    laneId,
    lost,
    duration
) {

    return new Promise(
        resolve => {

            const packet =
                document.createElement(
                    "div"
                );


            packet.className =
                "packet";


            if (lost) {

                packet.classList.add(
                    "lost"
                );

            }


            $(laneId).appendChild(
                packet
            );


            setTimeout(
                () => {

                    packet.style.transition =
                        `left ${duration}ms linear`;

                    packet.style.left =
                        "calc(100% - 20px)";

                },
                30
            );


            setTimeout(
                () => {

                    packet.remove();

                    resolve();

                },
                duration + 50
            );

        }
    );

}


/* =====================================================
   TRANSMIT ONE PACKET
===================================================== */

async function transmitPacket(
    packetNumber
) {

    await waitForResume();


    const p =
        getParameters();


    const delay =
        calculateDelays();


    const packetId =
        "P-" +
        String(packetNumber)
            .padStart(3, "0");


    $("activePacket").textContent =
        packetId;


    $("packetStage").textContent =
        "CREATED";


    addLog(
        `${packetId} created at PC-01.`
    );


    await sleep(200);


    await waitForResume();


    $("packetStage").textContent =
        "TRANSMITTING";


    addLog(
        `${packetId} is being transmitted.`
    );


    /*
        Random packet loss

    */

    const isLost =
        Math.random() * 100 <
        p.lossProbability;


    const speed =
        Number(
            $("simulationSpeed").value
        );


    const transmissionAnimation =
        Math.max(
            300,
            Math.min(
                1600,
                delay.transmission * 120
            )
        ) / speed;


    await animatePacket(
        "laneOne",
        isLost,
        transmissionAnimation
    );


    await waitForResume();


    /*

        PACKET LOST

    */

    if (isLost) {

        $("packetStage").textContent =
            "⚠ PACKET LOST";


        addLog(
            `${packetId} was lost during transmission.`,
            "warning"
        );


        createRecord(
            packetNumber,
            "LOST"
        );


        await sleep(
            300 / speed
        );


        return;

    }


    /*

        PACKET REACHES ROUTER

    */

    $("packetStage").textContent =
        "AT ROUTER";


    addLog(
        `${packetId} reached Router-01.`
    );


    await sleep(
        200 / speed
    );


    await waitForResume();


    /*

        PROPAGATION

    */

    $("packetStage").textContent =
        "PROPAGATING";


    addLog(
        `${packetId} is propagating toward Server-01.`
    );


    const propagationAnimation =
        Math.max(
            300,
            Math.min(
                1600,
                delay.propagation * 120
            )
        ) / speed;


    await animatePacket(
        "laneTwo",
        false,
        propagationAnimation
    );


    await waitForResume();


    $("packetStage").textContent =
        "RECEIVED";


    addLog(
        `${packetId} successfully reached Server-01.`,
        "success"
    );


    createRecord(
        packetNumber,
        "DELIVERED"
    );


    await sleep(
        250 / speed
    );

}


/* =====================================================
   START SIMULATION
===================================================== */

async function startSimulation() {

    if (simulationRunning) {

        return;

    }


    simulationRunning = true;

    simulationPaused = false;


    records = [];

    performanceData = [];


    renderPacketTable();


    $("log").innerHTML = "";


    updateDelayDisplay();


    $("systemStatus").textContent =
        "SIMULATION RUNNING";


    $("simulationState").textContent =
        "RUNNING";


    $("simulationState").className =
        "health moderate";


    addLog(
        "Simulation initialized."
    );


    const p =
        getParameters();


    addLog(
        `Packet size: ${p.packetSize} Bytes`
    );


    addLog(
        `Bandwidth: ${p.bandwidth} Mbps`
    );


    addLog(
        `Packet loss probability: ${p.lossProbability}%`
    );


    const scenario =
        $("scenario").value;


    if (scenario === "congested") {

        addLog(
            "Congested network scenario selected."
        );

    }


    if (scenario === "latency") {

        addLog(
            "High latency scenario selected."
        );

    }


    if (scenario === "unstable") {

        addLog(
            "Unstable network scenario selected."
        );

    }


    for (
        let i = 1;
        i <= p.packetCount;
        i++
    ) {

        await transmitPacket(
            i
        );


        await sleep(
            300
        );

    }


    simulationRunning =
        false;


    $("systemStatus").textContent =
        "SIMULATION COMPLETE";


    $("simulationState").textContent =
        "COMPLETE";


    $("simulationState").className =
        "health excellent";


    $("chartMessage").textContent =
        `${records.length} packets analyzed`;


    addLog(
        "Simulation completed successfully.",
        "success"
    );


    showToast(
        "Simulation completed!"
    );

}


/* =====================================================
   PAUSE / RESUME
===================================================== */

function togglePause() {

    if (!simulationRunning) {

        return;

    }


    simulationPaused =
        !simulationPaused;


    if (simulationPaused) {

        $("pauseButton").textContent =
            "▶ RESUME";


        $("systemStatus").textContent =
            "SIMULATION PAUSED";


        $("packetStage").textContent =
            "PAUSED";


        addLog(
            "Simulation paused."
        );

    }

    else {

        $("pauseButton").textContent =
            "Ⅱ PAUSE";


        $("systemStatus").textContent =
            "SIMULATION RUNNING";


        addLog(
            "Simulation resumed."
        );


        pauseResolvers.forEach(
            resolve =>
                resolve()
        );


        pauseResolvers = [];

    }

}


/* =====================================================
   RESET
===================================================== */

function resetSimulation() {

    simulationRunning =
        false;


    simulationPaused =
        false;


    records = [];

    performanceData = [];


    $("laneOne").innerHTML =
        "";

    $("laneTwo").innerHTML =
        "";


    $("activePacket").textContent =
        "—";


    $("packetStage").textContent =
        "Waiting...";


    $("systemStatus").textContent =
        "SYSTEM READY";


    $("simulationState").textContent =
        "READY";


    $("simulationState").className =
        "health excellent";


    $("pauseButton").textContent =
        "Ⅱ PAUSE";


    $("log").innerHTML =
        "<p>System initialized...</p>";


    renderPacketTable();


    updateDelayDisplay();


    showToast(
        "Simulator reset."
    );

}


/* =====================================================
   CALCULATION EXPLAINER
===================================================== */

function explainCalculation() {

    const p =
        getParameters();


    const delay =
        calculateDelays();


    $("calculationExplanation").innerHTML = `

        <h2>
            Current Calculation
        </h2>

        <p>

            <b>
                1. Convert packet size:
            </b>

            ${p.packetSize} Bytes × 8

            =

            <b>
                ${(p.packetSize * 8).toLocaleString()}
                bits
            </b>

        </p>


        <p>

            <b>
                2. Transmission Delay:
            </b>

            Packet Size ÷ Bandwidth

            <br>

            =

            ${(p.packetSize * 8).toLocaleString()}

            ÷

            ${(p.bandwidth * 1000000).toLocaleString()}

            <br>

            =

            <b>
                ${delay.transmission.toFixed(3)}
                ms
            </b>

        </p>


        <p>

            <b>
                3. Propagation Delay:
            </b>

            Distance ÷ Propagation Speed

            <br>

            =

            ${p.distance}

            ÷

            ${p.propagationSpeed.toLocaleString()}

            <br>

            =

            <b>
                ${delay.propagation.toFixed(3)}
                ms
            </b>

        </p>


        <p>

            <b>
                4. Total Delay:
            </b>

            ${delay.transmission.toFixed(3)}

            +

            ${delay.propagation.toFixed(3)}

            =

            <b>
                ${delay.total.toFixed(3)}
                ms
            </b>

        </p>

    `;


    /*
        Switch to theory tab
    */

    document
        .querySelectorAll(".page")
        .forEach(
            page =>
                page.classList.remove(
                    "active"
                )
        );


    $("theory")
        .classList.add(
            "active"
        );


    document
        .querySelectorAll(".tab")
        .forEach(
            tab =>
                tab.classList.toggle(
                    "active",
                    tab.dataset.tab ===
                    "theory"
                )
        );

}


/* =====================================================
   PERFORMANCE CHART
===================================================== */

function drawPerformanceChart() {

    const canvas =
        $("performanceChart");


    const ctx =
        canvas.getContext(
            "2d"
        );


    const width =
        canvas.clientWidth;


    const height =
        200;


    const ratio =
        window.devicePixelRatio || 1;


    canvas.width =
        width * ratio;


    canvas.height =
        height * ratio;


    ctx.scale(
        ratio,
        ratio
    );


    ctx.clearRect(
        0,
        0,
        width,
        height
    );


    /*
        Grid
    */

    ctx.strokeStyle =
        "#1a2d48";


    ctx.lineWidth =
        1;


    for (
        let i = 1;
        i < 5;
        i++
    ) {

        const y =
            i *
            height /
            5;


        ctx.beginPath();

        ctx.moveTo(
            0,
            y
        );

        ctx.lineTo(
            width,
            y
        );

        ctx.stroke();

    }


    if (
        performanceData.length === 0
    ) {

        ctx.fillStyle =
            "#5e728e";


        ctx.font =
            "12px Arial";


        ctx.fillText(
            "Run a simulation to populate the performance timeline.",
            20,
            35
        );


        return;

    }


    const max =
        Math.max(
            ...performanceData,
            1
        );


    ctx.strokeStyle =
        "#54adff";


    ctx.lineWidth =
        3;


    ctx.beginPath();


    performanceData.forEach(
        (value, index) => {

            const x =
                performanceData.length === 1
                    ? width / 2
                    : index /
                      (performanceData.length - 1) *
                      width;


            const y =
                height -
                25 -
                (
                    value /
                    max
                ) *
                (
                    height -
                    50
                );


            if (index === 0) {

                ctx.moveTo(
                    x,
                    y
                );

            }

            else {

                ctx.lineTo(
                    x,
                    y
                );

            }

        }
    );


    ctx.stroke();

}


/* =====================================================
   BANDWIDTH EXPERIMENT
===================================================== */

function runBandwidthExperiment() {

    const packetSize =
        Number(
            $("experimentPacketSize").value
        ) || 1000;


    const bandwidths =
        [
            1,
            5,
            10,
            25,
            50,
            100
        ];


    const results =
        bandwidths.map(
            bandwidth => {

                const delay =
                    (
                        packetSize *
                        8
                    ) /
                    (
                        bandwidth *
                        1000000
                    ) *
                    1000;


                return {

                    bandwidth:
                        bandwidth,

                    delay:
                        delay

                };

            }
        );


    $("bandwidthResults").innerHTML =
        results
            .map(
                result => `

                    <div>

                        <b>
                            ${result.bandwidth}
                            Mbps
                        </b>

                        →

                        ${result.delay.toFixed(3)}
                        ms

                    </div>

                `
            )
            .join("");


    experimentData =
        results.map(
            r => r.delay
        );


    $("experimentMessage").textContent =
        "Bandwidth vs transmission delay";


    drawExperimentChart(
        true
    );

}


/* =====================================================
   PACKET LOSS EXPERIMENT
===================================================== */

function runLossExperiment() {

    const packets =
        Math.max(
            10,
            Number(
                $("experimentPackets").value
            ) || 100
        );


    const probability =
        Math.min(
            100,
            Math.max(
                0,
                Number(
                    $("experimentLoss").value
                ) || 0
            )
        );


    const results = [];


    /*
        Five trials
    */

    for (
        let trial = 1;
        trial <= 5;
        trial++
    ) {

        let lost = 0;


        for (
            let packet = 0;
            packet < packets;
            packet++
        ) {

            if (
                Math.random() * 100 <
                probability
            ) {

                lost++;

            }

        }


        results.push(
            (
                lost /
                packets
            ) * 100
        );

    }


    const average =
        results.reduce(
            (sum, value) =>
                sum + value,
            0
        ) /
        results.length;


    $("lossResults").innerHTML = `

        <b>
            Expected:
        </b>

        ${probability}%

        <br>

        <b>
            Trial Results:
        </b>

        ${results
            .map(
                value =>
                    value.toFixed(1) +
                    "%"
            )
            .join(" • ")}

        <br>

        <b>
            Average:
        </b>

        ${average.toFixed(1)}%

    `;


    experimentData =
        results;


    $("experimentMessage").textContent =
        "Actual packet loss across 5 trials";


    drawExperimentChart(
        false
    );

}


/* =====================================================
   EXPERIMENT CHART
===================================================== */

function drawExperimentChart(
    bandwidthMode
) {

    const canvas =
        $("experimentChart");


    const ctx =
        canvas.getContext(
            "2d"
        );


    const width =
        canvas.clientWidth;


    const height =
        250;


    const ratio =
        window.devicePixelRatio || 1;


    canvas.width =
        width * ratio;


    canvas.height =
        height * ratio;


    ctx.scale(
        ratio,
        ratio
    );


    ctx.clearRect(
        0,
        0,
        width,
        height
    );


    if (
        experimentData.length === 0
    ) {

        return;

    }


    const max =
        Math.max(
            ...experimentData,
            1
        );


    const gap =
        width /
        (
            experimentData.length +
            1
        );


    experimentData.forEach(
        (value, index) => {

            const barHeight =
                (
                    value /
                    max
                ) *
                (
                    height -
                    55
                );


            const x =
                gap *
                (index + 1);


            const y =
                height -
                35 -
                barHeight;


            ctx.fillStyle =
                "#2f91e5";


            ctx.fillRect(
                x - 18,
                y,
                36,
                barHeight
            );


            ctx.fillStyle =
                "#8094b0";


            ctx.font =
                "11px Arial";


            const label =
                bandwidthMode
                    ? [
                        1,
                        5,
                        10,
                        25,
                        50,
                        100
                    ][index] +
                    " Mbps"

                    : "Trial " +
                      (index + 1);


            ctx.fillText(
                label,
                x - 20,
                height - 12
            );

        }
    );

}


/* =====================================================
   EXPORT CSV
===================================================== */

function exportCSV() {

    if (
        records.length === 0
    ) {

        showToast(
            "No packet records available."
        );

        return;

    }


    let csv =
        "Packet,Size(Bytes),Status,Transmission(ms),Propagation(ms),Total(ms)\n";


    records.forEach(
        record => {

            csv +=
                `${record.id},` +
                `${record.size},` +
                `${record.status},` +
                `${record.transmission.toFixed(3)},` +
                `${record.propagation.toFixed(3)},` +
                `${record.total.toFixed(3)}\n`;

        }
    );


    const blob =
        new Blob(
            [csv],
            {
                type:
                    "text/csv"
            }
        );


    const url =
        URL.createObjectURL(
            blob
        );


    const link =
        document.createElement(
            "a"
        );


    link.href =
        url;


    link.download =
        "packet-transmission-results.csv";


    link.click();


    URL.revokeObjectURL(
        url
    );


    showToast(
        "CSV exported successfully."
    );

}


/* =====================================================
   TOAST
===================================================== */

function showToast(
    message
) {

    const toast =
        $("toast");


    toast.textContent =
        message;


    toast.classList.add(
        "show"
    );


    setTimeout(
        () => {

            toast.classList.remove(
                "show"
            );

        },
        2500
    );

}


/* =====================================================
   EVENT LISTENERS
===================================================== */


/*
    Navigation
*/

document
    .querySelectorAll(".tab")
    .forEach(
        tab => {

            tab.addEventListener(
                "click",
                () => {

                    document
                        .querySelectorAll(
                            ".tab"
                        )
                        .forEach(
                            item =>
                                item.classList.remove(
                                    "active"
                                )
                        );


                    document
                        .querySelectorAll(
                            ".page"
                        )
                        .forEach(
                            page =>
                                page.classList.remove(
                                    "active"
                                )
                        );


                    tab.classList.add(
                        "active"
                    );


                    $(
                        tab.dataset.tab
                    )
                    .classList.add(
                        "active"
                    );

                }
            );

        }
    );


/*
    Parameter changes
*/

[
    "packetSize",
    "bandwidth",
    "distance",
    "propagationSpeed",
    "lossProbability",
    "packetCount"
]
.forEach(
    id => {

        $(id)
            .addEventListener(
                "input",
                updateDelayDisplay
            );

    }
);


$("scenario")
    .addEventListener(
        "change",
        updateDelayDisplay
    );


/*
    Buttons
*/

$("startButton")
    .addEventListener(
        "click",
        startSimulation
    );


$("pauseButton")
    .addEventListener(
        "click",
        togglePause
    );


$("resetButton")
    .addEventListener(
        "click",
        resetSimulation
    );


$("explainButton")
    .addEventListener(
        "click",
        explainCalculation
    );


$("clearLog")
    .addEventListener(
        "click",
        () => {

            $("log").innerHTML =
                "";

        }
    );


$("bandwidthExperiment")
    .addEventListener(
        "click",
        runBandwidthExperiment
    );


$("lossExperiment")
    .addEventListener(
        "click",
        runLossExperiment
    );


$("exportButton")
    .addEventListener(
        "click",
        exportCSV
    );


/*
    Window resize
*/

window.addEventListener(
    "resize",
    () => {

        drawPerformanceChart();

        if (
            experimentData.length
        ) {

            drawExperimentChart(
                true
            );

        }

    }
);


/*
    Initial setup
*/

updateDelayDisplay();

drawPerformanceChart();