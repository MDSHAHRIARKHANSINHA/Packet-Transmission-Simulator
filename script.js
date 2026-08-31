/* =====================================================
   PACKET TRANSMISSION SIMULATOR 2.0
   Reliable Transmission + Retransmission + ACK
===================================================== */


/* =====================================================
   GLOBAL STATE
===================================================== */

let records = [];

let simulationRunning = false;

let simulationPaused = false;

let performanceData = [];

let experimentData = [];

let pauseResolvers = [];

let simulationToken = 0;


/* =====================================================
   SHORTCUT
===================================================== */

function $(id) {

    return document.getElementById(id);

}


/* =====================================================
   PARAMETERS
===================================================== */

function getParameters() {

    return {

        packetSize:
            Math.max(
                1,
                Number($("packetSize").value) || 1
            ),

        bandwidth:
            Math.max(
                0.1,
                Number($("bandwidth").value) || 0.1
            ),

        distance:
            Math.max(
                1,
                Number($("distance").value) || 1
            ),

        propagationSpeed:
            Math.max(
                1,
                Number($("propagationSpeed").value) || 1
            ),

        lossProbability:
            Math.min(
                100,
                Math.max(
                    0,
                    Number($("lossProbability").value) || 0
                )
            ),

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
   DELAY CALCULATION
===================================================== */

function calculateDelays() {

    const p =
        getParameters();


    /*
        Convert Bytes to Bits
    */

    const packetBits =
        p.packetSize * 8;


    /*
        Convert Mbps to bits/sec
    */

    const bandwidthBits =
        p.bandwidth * 1000000;


    /*
        Transmission Delay

        Tt = L / R

    */

    const transmissionSeconds =
        packetBits /
        bandwidthBits;


    const transmissionMs =
        transmissionSeconds * 1000;


    /*
        Propagation Delay

        Tp = Distance / Speed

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


    const scenarioNames = {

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
        scenarioNames[scenario];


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

        <span>
            Retransmission:
            ${
                $("retransmission").value === "on"
                    ? "ON"
                    : "OFF"
            }
        </span>

        <span>
            Max Retries:
            ${$("maxRetries").value}
        </span>

    `;

}


/* =====================================================
   GET ORIGINAL PACKET IDS
===================================================== */

function getPacketIds() {

    return [
        ...new Set(
            records.map(
                record => record.id
            )
        )
    ];

}


/* =====================================================
   GET FINAL RESULT FOR EACH PACKET
===================================================== */

function getFinalResults() {

    const result = {};

    records.forEach(
        record => {

            result[record.id] =
                record.status === "DELIVERED"
                    ? "DELIVERED"
                    : "LOST";

        }
    );


    return result;

}


/* =====================================================
   DASHBOARD
===================================================== */

function updateDashboard() {

    const packetIds =
        getPacketIds();


    const finalResults =
        getFinalResults();


    const originalPackets =
        packetIds.length;


    const delivered =
        Object.values(
            finalResults
        )
        .filter(
            value =>
                value === "DELIVERED"
        )
        .length;


    const finalDropped =
        Object.values(
            finalResults
        )
        .filter(
            value =>
                value === "LOST"
        )
        .length;


    const attempts =
        records.length;


    const retransmissions =
        records.filter(
            record =>
                record.attempt > 1
        ).length;


    const lostAttempts =
        records.filter(
            record =>
                record.status === "LOST"
        ).length;


    /*
        Recovery means:

        packet was lost at least once
        and eventually delivered.
    */

    let recoveredPackets = 0;


    packetIds.forEach(
        id => {

            const packetRecords =
                records.filter(
                    record =>
                        record.id === id
                );


            const hadLoss =
                packetRecords.some(
                    record =>
                        record.status === "LOST"
                );


            const wasDelivered =
                packetRecords.some(
                    record =>
                        record.status === "DELIVERED"
                );


            if (
                hadLoss &&
                wasDelivered
            ) {

                recoveredPackets++;

            }

        }
    );


    const packetsWithLoss =
        packetIds.filter(
            id =>
                records.some(
                    record =>
                        record.id === id &&
                        record.status === "LOST"
                )
        ).length;


    const deliveryRate =
        originalPackets > 0
            ? delivered /
              originalPackets *
              100
            : 0;


    const recoveryRate =
        packetsWithLoss > 0
            ? recoveredPackets /
              packetsWithLoss *
              100
            : 0;


    const delay =
        calculateDelays();


    $("dashboardTotal").textContent =
        originalPackets;


    $("dashboardDelivered").textContent =
        delivered;


    $("dashboardLost").textContent =
        finalDropped;


    $("dashboardDelivery").textContent =
        deliveryRate.toFixed(1) +
        "%";


    $("dashboardDelivery2").textContent =
        deliveryRate.toFixed(1) +
        "%";


    $("dashboardAttempts").textContent =
        attempts;


    $("dashboardRetransmissions").textContent =
        retransmissions;


    $("dashboardLostAttempts").textContent =
        lostAttempts;


    $("dashboardRecovery").textContent =
        recoveryRate.toFixed(1) +
        "%";


    $("dashboardDelay").textContent =
        delay.total.toFixed(3) +
        " ms";


    /*
        Network health
    */

    let score =
        100 -
        (
            finalDropped /
            Math.max(
                1,
                originalPackets
            )
        ) *
        100;


    score -=
        Math.min(
            20,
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

    if (
        delivered > 0 &&
        records.length > 0
    ) {

        const p =
            getParameters();


        const deliveredBits =
            delivered *
            p.packetSize *
            8;


        const totalTime =
            records.reduce(
                (
                    sum,
                    record
                ) =>
                    sum +
                    record.total,
                0
            ) / 1000;


        const throughput =
            totalTime > 0
                ? deliveredBits /
                  totalTime /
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


    /*
        Monitor summary
    */

    $("monitorOriginal").textContent =
        originalPackets;


    $("monitorAttempts").textContent =
        attempts;


    $("monitorRetries").textContent =
        retransmissions;


    $("monitorDelivered").textContent =
        delivered;


    $("monitorDropped").textContent =
        finalDropped;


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
   CHECK TOKEN
===================================================== */

function isSimulationValid(token) {

    return (
        simulationRunning &&
        token === simulationToken
    );

}


/* =====================================================
   PAUSE
===================================================== */

async function waitForResume(token) {

    while (
        simulationPaused &&
        isSimulationValid(token)
    ) {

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


    if (type === "retry") {

        entry.className =
            "retry-log";

    }


    log.appendChild(
        entry
    );


    log.scrollTop =
        log.scrollHeight;

}


/* =====================================================
   CREATE RECORD
===================================================== */

function createRecord(
    packetNumber,
    attempt,
    status,
    delay
) {

    const p =
        getParameters();


    const record = {

        id:
            "P-" +
            String(packetNumber)
                .padStart(3, "0"),

        attempt:
            attempt,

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


    if (
        status === "DELIVERED"
    ) {

        performanceData.push(
            delay.total
        );

    }


    renderPacketTable();

    updateDashboard();

}


/* =====================================================
   PACKET TABLE
===================================================== */

function renderPacketTable() {

    const table =
        $("packetTable");


    if (
        records.length === 0
    ) {

        table.innerHTML = `

            <tr>

                <td
                    colspan="8"
                    class="empty"
                >

                    No packet records yet.

                </td>

            </tr>

        `;

        return;

    }


    table.innerHTML =
        records
            .map(
                record => `

                <tr>

                    <td>
                        <b>
                            ${record.id}
                        </b>
                    </td>


                    <td>

                        ${record.attempt}

                    </td>


                    <td>

                        ${record.size} B

                    </td>


                    <td>

                        PC-01 →
                        Router-01 →
                        Server-01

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
                        }"
                    >

                        ${
                            record.status === "LOST"
                                ? "⚠ LOST"
                                : "✓ DELIVERED"
                        }

                    </td>

                </tr>

            `
            )
            .join("");

}


/* =====================================================
   ANIMATE PACKET
===================================================== */

function animatePacket(
    laneId,
    lost,
    duration,
    token
) {

    return new Promise(
        resolve => {

            if (
                !isSimulationValid(token)
            ) {

                resolve();

                return;

            }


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


            requestAnimationFrame(
                () => {

                    if (
                        !isSimulationValid(token)
                    ) {

                        packet.remove();

                        resolve();

                        return;

                    }


                    packet.style.transition =
                        `left ${duration}ms linear`;


                    packet.style.left =
                        "calc(100% - 20px)";

                }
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
   CALCULATE SCENARIO LOSS
===================================================== */

function getScenarioLossProbability() {

    const p =
        getParameters();


    const scenario =
        $("scenario").value;


    let probability =
        p.lossProbability;


    if (
        scenario === "congested"
    ) {

        probability += 10;

    }


    if (
        scenario === "latency"
    ) {

        probability += 5;

    }


    if (
        scenario === "unstable"
    ) {

        probability += 20;

    }


    return Math.min(
        100,
        probability
    );

}


/* =====================================================
   TRANSMIT PACKET
===================================================== */

async function transmitPacket(
    packetNumber,
    token
) {

    const p =
        getParameters();


    const maxRetries =
        Math.max(
            0,
            Math.min(
                10,
                Number(
                    $("maxRetries").value
                ) || 0
            )
        );


    const retransmissionEnabled =
        $("retransmission").value ===
        "on";


    let attempt = 1;


    while (
        attempt <=
        maxRetries + 1 &&
        isSimulationValid(token)
    ) {

        await waitForResume(
            token
        );


        if (
            !isSimulationValid(token)
        ) {

            return;

        }


        const delay =
            calculateDelays();


        const packetId =
            "P-" +
            String(packetNumber)
                .padStart(3, "0");


        $("activePacket").textContent =
            packetId;


        if (
            attempt === 1
        ) {

            $("packetStage").textContent =
                "CREATED";


            addLog(
                `${packetId} created at PC-01.`
            );

        }

        else {

            $("packetStage").textContent =
                `RETRANSMISSION #${attempt}`;


            $("reliabilityStatus").textContent =
                `RETRY ${attempt}`;


            addLog(
                `${packetId}: retransmission attempt ${attempt} initiated.`,
                "retry"
            );

        }


        await sleep(
            250 /
            Number(
                $("simulationSpeed").value
            )
        );


        await waitForResume(
            token
        );


        if (
            !isSimulationValid(token)
        ) {

            return;

        }


        /* =========================================
           TRANSMISSION
        ========================================= */

        $("packetStage").textContent =
            "TRANSMITTING";


        addLog(
            `${packetId} attempt ${attempt}: transmitting...`
        );


        const lossProbability =
            getScenarioLossProbability();


        const isLost =
            Math.random() * 100 <
            lossProbability;


        const speed =
            Number(
                $("simulationSpeed").value
            );


        const animationDuration =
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
            animationDuration,
            token
        );


        await waitForResume(
            token
        );


        if (
            !isSimulationValid(token)
        ) {

            return;

        }


        /* =========================================
           PACKET LOST
        ========================================= */

        if (isLost) {

            $("packetStage").textContent =
                "⚠ PACKET LOST";


            $("reliabilityStatus").textContent =
                "LOSS DETECTED";


            addLog(
                `${packetId} attempt ${attempt} was lost.`,
                "warning"
            );


            createRecord(
                packetNumber,
                attempt,
                "LOST",
                delay
            );


            /*
                Retransmission disabled
            */

            if (
                !retransmissionEnabled
            ) {

                addLog(
                    `${packetId}: retransmission is OFF. Packet permanently dropped.`,
                    "warning"
                );


                $("packetStage").textContent =
                    "FINAL DROP";


                return;

            }


            /*
                Maximum retries reached
            */

            if (
                attempt >
                maxRetries
            ) {

                $("packetStage").textContent =
                    "FINAL DROP";


                $("reliabilityStatus").textContent =
                    "MAX RETRIES";


                addLog(
                    `${packetId}: maximum retry limit reached. Packet permanently dropped.`,
                    "warning"
                );


                return;

            }


            /* =====================================
               TIMEOUT
            ====================================== */

            $("packetStage").textContent =
                "WAITING FOR ACK";


            $("reliabilityStatus").textContent =
                "TIMEOUT";


            addLog(
                `${packetId}: waiting for ACK...`
            );


            await sleep(
                700 / speed
            );


            await waitForResume(
                token
            );


            if (
                !isSimulationValid(token)
            ) {

                return;

            }


            addLog(
                `${packetId}: ACK timeout detected.`,
                "warning"
            );


            $("packetStage").textContent =
                `RETRANSMITTING #${attempt + 1}`;


            $("reliabilityStatus").textContent =
                "RETRYING";


            addLog(
                `${packetId}: retransmission requested.`,
                "retry"
            );


            attempt++;

            continue;

        }


        /* =========================================
           ROUTER
        ========================================= */

        $("packetStage").textContent =
            "AT ROUTER";


        $("reliabilityStatus").textContent =
            "ROUTER ACTIVE";


        addLog(
            `${packetId} reached Router-01 on attempt ${attempt}.`
        );


        await sleep(
            250 / speed
        );


        await waitForResume(
            token
        );


        if (
            !isSimulationValid(token)
        ) {

            return;

        }


        /* =========================================
           PROPAGATION
        ========================================= */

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
            propagationAnimation,
            token
        );


        await waitForResume(
            token
        );


        if (
            !isSimulationValid(token)
        ) {

            return;

        }


        /* =========================================
           DESTINATION
        ========================================= */

        $("packetStage").textContent =
            "RECEIVED";


        $("reliabilityStatus").textContent =
            "PACKET RECEIVED";


        addLog(
            `${packetId} successfully reached Server-01.`,
            "success"
        );


        await sleep(
            300 / speed
        );


        /* =========================================
           ACK
        ========================================= */

        $("packetStage").textContent =
            "ACK RECEIVED ✓";


        $("reliabilityStatus").textContent =
            "ACK RECEIVED";


        addLog(
            `${packetId}: ACK received from Server-01.`,
            "success"
        );


        createRecord(
            packetNumber,
            attempt,
            "DELIVERED",
            delay
        );


        await sleep(
            300 / speed
        );


        return;

    }


    $("packetStage").textContent =
        "FAILED";

}


/* =====================================================
   START SIMULATION
===================================================== */

async function startSimulation() {

    if (
        simulationRunning
    ) {

        showToast(
            "Simulation is already running."
        );

        return;

    }


    simulationRunning =
        true;


    simulationPaused =
        false;


    simulationToken++;


    const token =
        simulationToken;


    records = [];

    performanceData = [];


    renderPacketTable();

    updateDashboard();


    $("log").innerHTML =
        "";


    $("systemStatus").textContent =
        "SIMULATION RUNNING";


    $("simulationState").textContent =
        "RUNNING";


    $("simulationState").className =
        "health moderate";


    $("reliabilityStatus").textContent =
        "ACTIVE";


    addLog(
        "Simulation initialized."
    );


    const p =
        getParameters();


    addLog(
        `Original packets: ${p.packetCount}`
    );


    addLog(
        `Packet size: ${p.packetSize} Bytes`
    );


    addLog(
        `Bandwidth: ${p.bandwidth} Mbps`
    );


    addLog(
        `Base packet loss probability: ${p.lossProbability}%`
    );


    addLog(
        `Retransmission: ${
            $("retransmission").value === "on"
                ? "ENABLED"
                : "DISABLED"
        }`
    );


    addLog(
        `Maximum retries: ${$("maxRetries").value}`
    );


    const scenario =
        $("scenario").value;


    addLog(
        `Scenario: ${
            scenario
        }`
    );


    for (
        let i = 1;
        i <= p.packetCount;
        i++
    ) {

        if (
            !isSimulationValid(token)
        ) {

            break;

        }


        await transmitPacket(
            i,
            token
        );


        await sleep(
            300 /
            Number(
                $("simulationSpeed").value
            )
        );

    }


    if (
        token !== simulationToken
    ) {

        return;

    }


    simulationRunning =
        false;


    simulationPaused =
        false;


    $("systemStatus").textContent =
        "SIMULATION COMPLETE";


    $("simulationState").textContent =
        "COMPLETE";


    $("simulationState").className =
        "health excellent";


    $("reliabilityStatus").textContent =
        "COMPLETE";


    $("chartMessage").textContent =
        `${p.packetCount} original packets analyzed`;


    updateDashboard();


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

    if (
        !simulationRunning
    ) {

        showToast(
            "Start a simulation first."
        );

        return;

    }


    simulationPaused =
        !simulationPaused;


    if (
        simulationPaused
    ) {

        $("pauseButton").textContent =
            "▶ RESUME";


        $("systemStatus").textContent =
            "SIMULATION PAUSED";


        $("packetStage").textContent =
            "PAUSED";


        $("reliabilityStatus").textContent =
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
            "Simulation resumed.",
            "success"
        );


        pauseResolvers
            .forEach(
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

    simulationToken++;


    simulationRunning =
        false;


    simulationPaused =
        false;


    pauseResolvers.forEach(
        resolve =>
            resolve()
    );


    pauseResolvers = [];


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


    $("reliabilityStatus").textContent =
        "READY";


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

    updateDashboard();


    $("chartMessage").textContent =
        "Waiting for simulation";


    showToast(
        "Simulator reset."
    );

}


/* =====================================================
   EXPLAIN CALCULATION
===================================================== */

function explainCalculation() {

    const p =
        getParameters();


    const delay =
        calculateDelays();


    const packetBits =
        p.packetSize * 8;


    const bandwidthBits =
        p.bandwidth * 1000000;


    $("calculationExplanation").innerHTML = `

        <h2>
            Current Calculation
        </h2>


        <p>

            <b>
                1. Packet Size Conversion
            </b>

            <br>

            ${p.packetSize} Bytes × 8

            =

            <b>
                ${packetBits.toLocaleString()}
                bits
            </b>

        </p>


        <p>

            <b>
                2. Transmission Delay
            </b>

            <br>

            Formula:

            Packet Size ÷ Bandwidth

            <br>

            =

            ${packetBits.toLocaleString()}

            ÷

            ${bandwidthBits.toLocaleString()}

            <br>

            =

            <b>
                ${delay.transmission.toFixed(3)}
                ms
            </b>

        </p>


        <p>

            <b>
                3. Propagation Delay
            </b>

            <br>

            Formula:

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
                4. Total Delay
            </b>

            <br>

            ${delay.transmission.toFixed(3)}

            +

            ${delay.propagation.toFixed(3)}

            =

            <b>
                ${delay.total.toFixed(3)}
                ms
            </b>

        </p>


        <p>

            <b>
                5. Reliability Mechanism
            </b>

            <br>

            If packet loss occurs:

            <br>

            <b>
                Packet Loss → Timeout →
                Retransmission → ACK
            </b>

        </p>

    `;


    switchToTab(
        "theory"
    );

}


/* =====================================================
   PERFORMANCE CHART
===================================================== */

function drawPerformanceChart() {

    const canvas =
        $("performanceChart");


    if (!canvas) {

        return;

    }


    const ctx =
        canvas.getContext(
            "2d"
        );


    const width =
        canvas.clientWidth || 600;


    const height =
        220;


    const ratio =
        window.devicePixelRatio || 1;


    canvas.width =
        width * ratio;


    canvas.height =
        height * ratio;


    ctx.setTransform(
        ratio,
        0,
        0,
        ratio,
        0,
        0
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
        (
            value,
            index
        ) => {

            const x =
                performanceData.length === 1
                    ? width / 2
                    : index /
                      (
                          performanceData.length - 1
                      ) *
                      width;


            const y =
                height -
                25 -
                (
                    value /
                    max
                ) *
                (
                    height - 50
                );


            if (
                index === 0
            ) {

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


    /*
        Draw points
    */

    ctx.fillStyle =
        "#54adff";


    performanceData.forEach(
        (
            value,
            index
        ) => {

            const x =
                performanceData.length === 1
                    ? width / 2
                    : index /
                      (
                          performanceData.length - 1
                      ) *
                      width;


            const y =
                height -
                25 -
                (
                    value /
                    max
                ) *
                (
                    height - 50
                );


            ctx.beginPath();

            ctx.arc(
                x,
                y,
                3,
                0,
                Math.PI * 2
            );

            ctx.fill();

        }
    );

}


/* =====================================================
   BANDWIDTH EXPERIMENT
===================================================== */

function runBandwidthExperiment() {

    const packetSize =
        Math.max(
            1,
            Number(
                $("experimentPacketSize").value
            ) || 1000
        );


    const bandwidths = [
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
            result =>
                result.delay
        );


    $("experimentMessage").textContent =
        "Bandwidth vs transmission delay";


    drawExperimentChart(
        "bandwidth"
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
            (
                sum,
                value
            ) =>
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
        "loss"
    );

}


/* =====================================================
   EXPERIMENT CHART
===================================================== */

function drawExperimentChart(
    mode
) {

    const canvas =
        $("experimentChart");


    if (!canvas) {

        return;

    }


    const ctx =
        canvas.getContext(
            "2d"
        );


    const width =
        canvas.clientWidth || 600;


    const height =
        250;


    const ratio =
        window.devicePixelRatio || 1;


    canvas.width =
        width * ratio;


    canvas.height =
        height * ratio;


    ctx.setTransform(
        ratio,
        0,
        0,
        ratio,
        0,
        0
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
            experimentData.length + 1
        );


    experimentData.forEach(
        (
            value,
            index
        ) => {

            const barHeight =
                (
                    value /
                    max
                ) *
                (
                    height - 60
                );


            const x =
                gap *
                (index + 1);


            const y =
                height -
                40 -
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


            let label;


            if (
                mode === "bandwidth"
            ) {

                const bandwidths = [
                    1,
                    5,
                    10,
                    25,
                    50,
                    100
                ];


                label =
                    bandwidths[index] +
                    "M";

            }

            else {

                label =
                    "Trial " +
                    (index + 1);

            }


            ctx.fillText(
                label,
                x - 20,
                height - 15
            );


            ctx.fillStyle =
                "#b6c8df";


            ctx.fillText(
                value.toFixed(2),
                x - 18,
                y - 7
            );

        }
    );

}


/* =====================================================
   CSV EXPORT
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
        "Packet,Attempt,Size(Bytes),Status,Transmission(ms),Propagation(ms),Total(ms)\n";


    records.forEach(
        record => {

            csv +=
                `${record.id},` +
                `${record.attempt},` +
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


    document.body.appendChild(
        link
    );


    link.click();


    link.remove();


    URL.revokeObjectURL(
        url
    );


    showToast(
        "CSV exported successfully."
    );

}


/* =====================================================
   NAVIGATION
===================================================== */

function switchToTab(
    tabName
) {

    document
        .querySelectorAll(".tab")
        .forEach(
            tab => {

                tab.classList.toggle(
                    "active",
                    tab.dataset.tab ===
                    tabName
                );

            }
        );


    document
        .querySelectorAll(".page")
        .forEach(
            page => {

                page.classList.toggle(
                    "active",
                    page.id ===
                    tabName
                );

            }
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

                    switchToTab(
                        tab.dataset.tab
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
    "packetCount",
    "maxRetries"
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


$("retransmission")
    .addEventListener(
        "change",
        updateDelayDisplay
    );


$("simulationSpeed")
    .addEventListener(
        "change",
        updateDelayDisplay
    );


/*
    Start
*/

$("startButton")
    .addEventListener(
        "click",
        startSimulation
    );


/*
    Pause
*/

$("pauseButton")
    .addEventListener(
        "click",
        togglePause
    );


/*
    Reset
*/

$("resetButton")
    .addEventListener(
        "click",
        resetSimulation
    );


/*
    Explain
*/

$("explainButton")
    .addEventListener(
        "click",
        explainCalculation
    );


/*
    Clear log
*/

$("clearLog")
    .addEventListener(
        "click",
        () => {

            $("log").innerHTML =
                "";

        }
    );


/*
    Experiments
*/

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


/*
    Export
*/

$("exportButton")
    .addEventListener(
        "click",
        exportCSV
    );


/*
    Resize
*/

window.addEventListener(
    "resize",
    () => {

        drawPerformanceChart();


        if (
            experimentData.length > 0
        ) {

            drawExperimentChart(
                "bandwidth"
            );

        }

    }
);


/* =====================================================
   INITIALIZE
===================================================== */

updateDelayDisplay();

renderPacketTable();

drawPerformanceChart();