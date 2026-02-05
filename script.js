javascript: (function() {
    const sleep = ms => new Promise(r => setTimeout(r, ms));

    function parseData(text) {
        return text.trim().split(/\r?\n/)
            .map(line => line.trim())
            .filter(Boolean)
            .map(line => {
                let parts = line.split(/\t+/);
                if (parts.length < 5) parts = line.split(/\s{2,}/);
                return {
                    desc:  parts[0] || "",
                    item:  parts[1] || "",
                    qty:   parts[2] || "",
                    price: parts[3] || "",
                    acct:  parts[4] || ""
                };
            });
    }

    function findInput(td) {
        const container = td.querySelector(".rgBatchContainer");
        if (!container) return null;
        return container.querySelector("input.riTextBox, textarea.riTextBox");
    }

    function updateClientState(input) {
        const cs = document.getElementById(input.id + "_ClientState");
        if (!cs) return;
        try {
            let state = JSON.parse(cs.value);
            state.valueAsString = input.value;
            state.lastSetTextBoxValue = input.value;
            cs.value = JSON.stringify(state);
        } catch (e) {
            console.error("State update failed", e);
        }
    }

    async function enterValue(td, value) {
        td.scrollIntoView({ block: "center" });
        td.click();
        await sleep(220); // Wait for cell to enter edit mode, if you don't do this it fails...

        const input = findInput(td);
        if (!input) return;

        input.value = value ?? "";
        updateClientState(input);

        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
        input.dispatchEvent(new Event("blur", { bubbles: true }));
        await sleep(140);
    }

    async function fillGrid(items) {
        const rows = [...document.querySelectorAll("tr[id*='grdDetails_ctl00__']")];
        const count = Math.min(rows.length, items.length);

        for (let i = 0; i < count; i++) {
            const cells = rows[i].getElementsByTagName("td");
            const data = items[i];

            await enterValue(cells[2], data.acct);
            await enterValue(cells[3], data.desc);
            await enterValue(cells[4], data.item);
            await enterValue(cells[6], data.qty);
            await enterValue(cells[7], data.price);
        }

        showNotification(`✔ Filled ${count} rows`);
    }

    function showNotification(msg) {
        const m = document.createElement("div");
        m.textContent = msg;
        Object.assign(m.style, {
            position: "fixed", top: "12px", left: "50%",
            transform: "translateX(-50%)", background: "#000",
            color: "#fff", padding: "8px 14px", borderRadius: "6px",
            zIndex: 999999, fontSize: "12px", fontFamily: "system-ui"
        });
        document.body.appendChild(m);
        setTimeout(() => m.remove(), 3000);
    }

    if (document.getElementById("rqPasteOverlay")) return;

    const overlay = document.createElement("div");
    overlay.id = "rqPasteOverlay";
    Object.assign(overlay.style, {
        position: "fixed", top: "10%", left: "50%",
        transform: "translateX(-50%)", width: "480px", maxWidth: "90vw",
        background: "#f9fafb", border: "1px solid #ccc", borderRadius: "8px",
        padding: "12px", zIndex: 999999, boxShadow: "0 8px 20px rgba(0,0,0,.25)",
        fontFamily: "system-ui", fontSize: "13px"
    });

    overlay.innerHTML = `
        <div style="font-weight:600;margin-bottom:6px">Paste requisition lines</div>
        <div style="font-size:11px;margin-bottom:6px">Format: DESC [TAB] ITEM [TAB] QTY [TAB] PRICE [TAB] ACCT</div>
        <textarea id="rqPasteText" rows="10" style="width:100%;font-family:monospace;font-size:12px;margin-bottom:8px"></textarea>
        <div style="text-align:right">
            <button id="rqCancel">Cancel</button>
            <button id="rqRun" style="margin-left:6px; font-weight:bold;">Fill Grid</button>
        </div>
    `;

    document.body.appendChild(overlay);
    document.getElementById("rqPasteText").focus();

    document.getElementById("rqCancel").onclick = () => overlay.remove();
    document.getElementById("rqRun").onclick = async () => {
        const raw = document.getElementById("rqPasteText").value;
        overlay.remove();
        if (!raw.trim()) return;
        await fillGrid(parseData(raw));
    };
})();