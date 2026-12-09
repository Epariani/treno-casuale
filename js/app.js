/* Treno Casuale: interfaccia. La logica e' in gioco.js (oggetto globale Treno). */
(function () {
  "use strict";
  const T = window.Treno;
  const $ = (id) => document.getElementById(id);

  // ------------------------------------------------------------------ impostazioni
  const imp = {
    memoria: () => +$("memoria").value,
    tipi: () => [...document.querySelectorAll("#tipi input:checked")].map((x) => +x.value),
    inizio: () => document.querySelector("input[name=inizio]:checked").value,
    vel: () => +document.querySelector("input[name=vel]:checked").value,
    uscite: () => $("aiuto-uscite").checked,
    prob: () => $("aiuto-prob").checked,
    pensiero: () => $("aiuto-pensiero").checked,
  };

  function nomeMemoria(n) {
    if (n === 0) return "Pesce rosso: ricorda solo la carta sul tavolo";
    if (n < 5) return `Distratto: ricorda ${n === 1 ? "l'ultima carta" : "le ultime " + n + " carte"}`;
    if (n < 15) return `Attento: ricorda le ultime ${n} carte`;
    if (n < 50) return `Elefante: ricorda le ultime ${n} carte`;
    return "Contatore: ricorda tutte le carte uscite";
  }
  function soprannome(n) {
    return n === 0 ? "Pesce rosso" : n < 5 ? "Distratto" : n < 15 ? "Attento" : n < 50 ? "Elefante" : "Contatore";
  }

  function aggiornaMemoria() {
    const n = imp.memoria();
    $("memoria-val").textContent = n === 50 ? "tutte" : n;
    $("memoria-nome").textContent = nomeMemoria(n);
    document.querySelectorAll(".preset button").forEach((b) => b.classList.toggle("attivo", +b.dataset.mem === n));
    previsione();
  }

  let timerPrev = null, idPrev = 0;
  function previsione() {
    const tipi = imp.tipi();
    $("avviso-tipi").hidden = tipi.length > 0;
    $("inizia").disabled = tipi.length === 0;
    if (tipi.length === 0) { $("previsione-testo").textContent = "scegli almeno un tipo di domanda."; return; }
    const n = imp.memoria(), mio = ++idPrev;
    $("previsione-testo").textContent = "simulo qualche migliaio di partite…";
    clearTimeout(timerPrev);
    timerPrev = setTimeout(() => {
      const G = 1500;
      const v = T.controPesceRosso(n, tipi, G);
      if (mio !== idPrev) return;
      let s;
      if (n === 0) s = "È un pesce rosso: contro un altro pesce rosso vince il 50% delle partite, per definizione.";
      else s = `Contro un pesce rosso questo avversario vincerebbe il <b>${Math.round(100 * v)}%</b> delle partite (${2 * G} partite simulate).`;
      const soloVicine = tipi.every((x) => x === T.HL || x === T.INTERVALLO);
      if (soloVicine) s += " Con queste domande la memoria conta poco: a parità di memoria, chi comincia vince circa il 55%.";
      else s += " Colore e seme premiano la memoria: ogni carta ricordata conta.";
      $("previsione-testo").innerHTML = s;
    }, 120);
  }

  $("memoria").addEventListener("input", aggiornaMemoria);
  document.querySelectorAll(".preset button").forEach((b) =>
    b.addEventListener("click", () => { $("memoria").value = b.dataset.mem; aggiornaMemoria(); }));
  document.querySelectorAll("#tipi input").forEach((x) => x.addEventListener("change", previsione));

  // ------------------------------------------------------------------ carte
  function cartaHTML(k, cls, extra) {
    if (k === null || k === undefined) return `<div class="carta vuota ${cls || ""}"></div>`;
    const v = T.VALORI[T.valore(k) - 1], s = T.SEMI[T.seme(k)];
    return `<div class="carta ${T.rossa(k) ? "rossa" : ""} ${cls || ""}" aria-label="${T.nome(k)}">
      <div class="angolo alto">${v}<br>${s}</div><div class="centro">${s}</div>
      <div class="angolo basso">${v}<br>${s}</div>${extra || ""}</div>`;
  }

  // ------------------------------------------------------------------ stato
  let S = null;          // stato della partita
  let gen = 0;           // per annullare i timer di una partita abbandonata

  function nuovaPartita() {
    const tipi = imp.tipi();
    if (!tipi.length) return;
    gen++;
    const ini = imp.inizio();
    S = {
      m: T.mescola(), Q: T.domande(tipi), t: 1, n: imp.memoria(), tipi,
      turno: ini === "caso" ? (Math.random() < 0.5 ? "umano" : "cpu") : ini,
      punti: { umano: 0, cpu: 0 }, treno: 0, record: { umano: 0, cpu: 0 },
      domande: { umano: 0, cpu: 0 }, passiUmano: [], esito: null, anim: false, bloccato: false,
    };
    $("nome-cpu").textContent = `Computer · ${soprannome(S.n)}${S.n > 0 && S.n < 50 ? " (" + S.n + ")" : ""}`;
    $("stat-cpu").textContent = "Computer";
    $("impostazioni").hidden = true;
    $("fine").hidden = true;
    $("partita").hidden = false;
    $("pensiero").hidden = true;
    $("messaggio").innerHTML = "&nbsp;";
    $("messaggio").className = "messaggio";
    window.scrollTo({ top: 0, behavior: "smooth" });
    prossimoPasso();
  }

  // ------------------------------------------------------------------ disegno
  function disegnaTavolo() {
    const t = S.t, tipo = S.Q[t];
    const segna = t <= 51 && tipo === T.INTERVALLO ? "intervallo-estremo" : "";
    const badge = S.esito === null ? "" : `<div class="esito ${S.esito ? "si" : "no"}">${S.esito ? "✓" : "✗"}</div>`;
    $("carta-prec").innerHTML = cartaHTML(t >= 2 ? S.m[t - 2] : null, "piccola " + (t >= 2 ? segna : ""));
    $("carta-tav").innerHTML = cartaHTML(S.m[t - 1], "grande " + segna + (S.anim ? " gira" : ""), badge);
    S.anim = false;
    $("mazzo-num").textContent = `${52 - t} nel mazzo`;
    $("mazzo-num").previousElementSibling.style.visibility = 52 - t > 0 ? "visible" : "hidden";
  }

  function disegnaTabellone() {
    const q = Math.min(S.t, 51);
    $("dom-num").textContent = `domanda ${q} di 51`;
    $("barra-fill").style.width = `${(100 * (S.t - 1)) / 51}%`;
    for (const g of ["umano", "cpu"]) {
      $("punti-" + g).textContent = S.punti[g];
      $("g-" + g).classList.toggle("attivo", S.turno === g && S.t <= 51);
      const tr = S.turno === g && S.treno > 0
        ? `treno: <span class="vagoni">${"🚃".repeat(Math.min(S.treno, 12))}</span>${S.treno > 12 ? "…" : ""} ${S.treno}`
        : S.record[g] > 0 ? `treno più lungo: ${S.record[g]}` : "";
      $("treno-" + g).innerHTML = tr;
    }
  }

  function disegnaUscite() {
    const box = $("uscite");
    if (!imp.uscite()) { box.hidden = true; return; }
    box.hidden = false;
    const fuori = new Set(S.m.slice(0, S.t));
    let h = "<h3>Carte già uscite (barrate)</h3><table><tr><th></th>";
    for (const v of T.VALORI) h += `<th>${v}</th>`;
    h += "</tr>";
    for (let s = 0; s < 4; s++) {
      h += `<tr><th class="${s < 2 ? "rosso" : ""}">${T.SEMI[s]}</th>`;
      for (let v = 0; v < 13; v++) {
        const k = 4 * v + s;
        h += `<td class="${fuori.has(k) ? "fuori" : ""} ${s < 2 ? "rosso" : ""}">${T.VALORI[v]}</td>`;
      }
      h += "</tr>";
    }
    box.innerHTML = h + "</table>";
  }

  function etichetta(tipo, r) {
    if (tipo === T.HL) return r === "alta" ? "▲ Più alta" : "▼ Più bassa";
    if (tipo === T.COLORE) return r === "rossa" ? "Rossa" : "Nera";
    if (tipo === T.SEME) return T.SEMI[r];
    return r === "dentro" ? "Dentro" : "Fuori";
  }
  function aParole(tipo, r) {
    if (tipo === T.HL) return r === "alta" ? "più alta" : "più bassa";
    if (tipo === T.SEME) return T.NOMI_SEMI[r];
    return r;
  }

  function testoDomanda() {
    const t = S.t, tipo = S.Q[t], c = S.m[t - 1];
    if (tipo === T.HL) return `La prossima carta sarà più alta o più bassa di <b>${T.nome(c)}</b>?`;
    if (tipo === T.COLORE) return "La prossima carta sarà <b>rossa</b> o <b>nera</b>?";
    if (tipo === T.SEME) return "Di che <b>seme</b> sarà la prossima carta?";
    const [a, b] = T.estremi(S.m, t);
    if (a === b) return `Dentro o fuori? Le ultime due carte valgono entrambe <b>${T.VALORI[a - 1]}</b>: dentro non c'è niente.`;
    return `La prossima carta cadrà <b>tra ${T.VALORI[a - 1]} e ${T.VALORI[b - 1]}</b> o fuori?`;
  }

  function disegnaDomanda() {
    const t = S.t, tipo = S.Q[t];
    const mia = S.turno === "umano";
    $("di-chi").textContent = mia ? "Tocca a te" : "Tocca al computer";
    $("di-chi").className = "di-chi" + (mia ? "" : " cpu");
    $("testo-domanda").innerHTML = testoDomanda();
    const vere = imp.prob() ? T.valuta(tipo, S.m, t, S.m.slice(0, t)).op : null;
    const ordine = tipo === T.SEME ? [0, 1, 2, 3] : tipo === T.HL ? ["alta", "bassa"]
      : tipo === T.COLORE ? ["rossa", "nera"] : ["dentro", "fuori"];
    $("risposte").innerHTML = ordine.map((r) => {
      const o = vere && vere.find((x) => x.r === r);
      const p = o ? `<span class="prob">${Math.round(100 * o.p)}%</span>` : "";
      const cls = tipo === T.SEME ? `seme ${r < 2 ? "rossa" : ""}` : "";
      const tit = tipo === T.SEME ? ` title="${T.NOMI_SEMI[r]}"` : "";
      return `<button type="button" class="risposta ${cls}" data-r="${r}"${tit} ${mia ? "" : "disabled"}>${etichetta(tipo, r)}${p}</button>`;
    }).join("");
    $("risposte").querySelectorAll("button").forEach((b) =>
      b.addEventListener("click", () => rispondiUmano(b.dataset.r)));
  }

  // ------------------------------------------------------------------ flusso
  function prossimoPasso() {
    disegnaTabellone();
    disegnaTavolo();
    disegnaUscite();
    if (S.t > 51) { fine(); return; }
    disegnaDomanda();
    S.bloccato = S.turno !== "umano";
    if (S.turno === "cpu") {
      const mio = gen;
      setTimeout(() => { if (mio === gen) mossaCpu(); }, imp.vel());
    }
  }

  function decodifica(tipo, r) { return tipo === T.SEME ? +r : r; }

  function rispondiUmano(r) {
    if (!S || S.bloccato || S.turno !== "umano" || S.t > 51) return;
    S.bloccato = true;
    $("pensiero").hidden = true;
    const tipo = S.Q[S.t];
    // per il riepilogo finale: che cosa avrebbero risposto un pesce rosso e chi ricorda tutto
    S.passiUmano.push({
      pr: T.giusta(tipo, T.decidi(tipo, S.m, S.t, 0).scelta, S.m, S.t),
      tutto: T.giusta(tipo, T.decidi(tipo, S.m, S.t, 50).scelta, S.m, S.t),
    });
    risolvi(decodifica(tipo, r), "umano");
  }

  function mossaCpu() {
    const t = S.t, tipo = S.Q[t];
    const d = T.decidi(tipo, S.m, t, S.n);
    const btn = [...$("risposte").querySelectorAll("button")].find((b) => decodifica(tipo, b.dataset.r) === d.scelta);
    if (btn) btn.classList.add("scelta-cpu");
    if (imp.pensiero()) {
      const ric = d.ricordate === 1 ? "Ricordo solo la carta sul tavolo"
        : `Ricordo ${d.ricordate} carte`;
      const plur = { alta: "più alte", bassa: "più basse", rossa: "rosse", nera: "nere", dentro: "dentro", fuori: "fuori" };
      const parti = d.op.map((o) => `${o.f} ${tipo === T.SEME ? "di " + T.NOMI_SEMI[o.r] : plur[o.r]}`);
      const pari = d.pari > 0 ? ` e ${d.pari} ${d.pari === 1 ? "uguale" : "uguali"}, che valgono comunque` : "";
      $("pensiero").innerHTML = `<b>Il computer:</b> «${ric}. Tra le ${d.tot} carte che non ricordo, `
        + `${parti.join(", ")}${pari}: dico <b>${aParole(tipo, d.scelta)}</b> (${Math.round(100 * d.p)}%).»`;
      $("pensiero").hidden = false;
    }
    const mio = gen;
    setTimeout(() => { if (mio === gen) risolvi(d.scelta, "cpu"); }, Math.max(300, imp.vel() * 0.8));
  }

  function risolvi(risposta, chi) {
    const t = S.t, tipo = S.Q[t], x = S.m[t];
    const ok = T.giusta(tipo, risposta, S.m, t);
    S.domande[chi]++;
    S.esito = ok;
    S.anim = true;
    S.t++;
    const altro = chi === "umano" ? "cpu" : "umano";
    const msg = $("messaggio");
    if (ok) {
      S.punti[chi]++;
      S.treno++;
      S.record[chi] = Math.max(S.record[chi], S.treno);
      msg.className = "messaggio si";
      const vale = (tipo === T.HL && T.valore(x) === T.valore(S.m[t - 1]))
        || (tipo === T.INTERVALLO && T.estremi(S.m, t).includes(T.valore(x))) ? " (stesso valore: vale comunque)" : "";
      msg.innerHTML = chi === "umano" ? `È uscito ${T.nome(x)}${vale}: giusto! +1, continui tu.`
        : `È uscito ${T.nome(x)}${vale}: il computer indovina e continua.`;
    } else {
      S.turno = altro;
      S.treno = 0;
      msg.className = "messaggio no";
      msg.innerHTML = chi === "umano" ? `È uscito ${T.nome(x)}: sbagliato, la mano passa al computer.`
        : `È uscito ${T.nome(x)}: il computer sbaglia, tocca a te!`;
    }
    disegnaTabellone();
    disegnaTavolo();
    disegnaUscite();
    $("risposte").querySelectorAll("button").forEach((b) => (b.disabled = true));
    if (S.t <= 51) {
      $("di-chi").textContent = S.turno === "umano" ? "Tocca a te" : "Tocca al computer";
      $("di-chi").className = "di-chi" + (S.turno === "umano" ? "" : " cpu");
    }
    const mio = gen;
    const attesa = chi === "cpu" ? imp.vel() : (ok ? 650 : 1100);
    setTimeout(() => { if (mio === gen) prossimoPasso(); }, attesa);
  }

  function fine() {
    $("risposte").innerHTML = "";
    $("testo-domanda").innerHTML = "Il mazzo è finito!";
    $("di-chi").textContent = "";
    const pu = S.punti.umano, pc = S.punti.cpu;
    $("fine-titolo").textContent = pu > pc ? "Hai vinto! 🎉" : pu < pc ? "Ha vinto il computer" : "Pareggio";
    $("fine-sotto").textContent = `${pu} a ${pc}`;
    const perc = (a, b) => (b ? Math.round((100 * a) / b) + "%" : "–");
    $("stat-corpo").innerHTML = [
      ["Domande toccate", S.domande.umano, S.domande.cpu],
      ["Risposte giuste", pu, pc],
      ["Percentuale", perc(pu, S.domande.umano), perc(pc, S.domande.cpu)],
      ["Treno più lungo", S.record.umano, S.record.cpu],
    ].map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("");
    const N = S.passiUmano.length;
    if (N > 0) {
      const pr = S.passiUmano.filter((x) => x.pr).length, tu = S.passiUmano.filter((x) => x.tutto).length;
      $("fine-nota").innerHTML = `Sulle tue stesse ${N} domande, con le stesse carte, un pesce rosso ne avrebbe `
        + `indovinate <b>${pr}</b> e chi ricorda tutto <b>${tu}</b>. Tu: <b>${pu}</b>.`;
    } else {
      $("fine-nota").textContent = "Non ti è toccata nemmeno una domanda: il computer non ha mai sbagliato!";
    }
    $("fine").hidden = false;
  }

  // ------------------------------------------------------------------ tastiera
  document.addEventListener("keydown", (e) => {
    if (!S || $("partita").hidden || !$("fine").hidden || S.turno !== "umano" || S.bloccato) return;
    const tipo = S.Q[S.t], k = e.key.toLowerCase();
    const mappa = {
      [T.HL]: { arrowup: "alta", arrowdown: "bassa" },
      [T.COLORE]: { r: "rossa", n: "nera" },
      [T.SEME]: { 1: "0", 2: "1", 3: "2", 4: "3" },
      [T.INTERVALLO]: { d: "dentro", f: "fuori" },
    }[tipo];
    if (mappa && mappa[k] !== undefined) { e.preventDefault(); rispondiUmano(mappa[k]); }
  });

  // ------------------------------------------------------------------ pulsanti
  $("inizia").addEventListener("click", nuovaPartita);
  $("rivincita").addEventListener("click", nuovaPartita);
  function torna() {
    gen++;
    S = null;
    $("fine").hidden = true;
    $("partita").hidden = true;
    $("impostazioni").hidden = false;
  }
  $("cambia").addEventListener("click", torna);
  $("abbandona").addEventListener("click", torna);

  aggiornaMemoria();
})();
