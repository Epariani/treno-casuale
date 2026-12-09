/* Treno Casuale: regole e giocatore con memoria limitata.
 * Stesse regole e stessa strategia di codice/treno.py.
 *
 * Carta k = 0..51: valore floor(k/4)+1 (asso 1 ... re 13), seme k%4
 * (0 cuori, 1 quadri = rosse; 2 fiori, 3 picche = nere).
 * Il mazzo `m` e' un array di 52 carte; al passo t = 1..51 sono scoperte m[0..t-1]
 * (sul tavolo c'e' m[t-1]) e si risponde a una domanda sulla carta m[t].
 */
(function (root) {
  "use strict";

  const HL = 0, COLORE = 1, SEME = 2, INTERVALLO = 3;
  const NOMI = ["Più alta o più bassa", "Rossa o nera", "Di che seme", "Dentro o fuori"];
  const VALORI = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  const SEMI = ["♥", "♦", "♣", "♠"];
  const NOMI_SEMI = ["cuori", "quadri", "fiori", "picche"];

  const valore = (k) => Math.floor(k / 4) + 1;
  const seme = (k) => k % 4;
  const rossa = (k) => k % 4 < 2;
  const nome = (k) => VALORI[valore(k) - 1] + SEMI[seme(k)];

  function mescola(rng) {
    rng = rng || Math.random;
    const m = Array.from({ length: 52 }, (_, i) => i);
    for (let i = 51; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [m[i], m[j]] = [m[j], m[i]];
    }
    return m;
  }

  /* Tipi di domanda per i passi 1..51 (indice 0 inutilizzato). L'intervallo serve due
   * carte: al primo passo si estrae tra gli altri tipi (o alta/bassa se e' l'unico). */
  function domande(tipi, rng) {
    rng = rng || Math.random;
    const Q = [null];
    for (let t = 1; t <= 51; t++) {
      let ammessi = t === 1 ? tipi.filter((x) => x !== INTERVALLO) : tipi;
      if (ammessi.length === 0) ammessi = [HL];
      Q.push(ammessi[Math.floor(rng() * ammessi.length)]);
    }
    return Q;
  }

  /* Le carte che conosce, al passo t, chi ricorda n carte oltre a quella sul tavolo.
   * Le carte nominate dalla domanda (le ultime due per l'intervallo) sono sempre note. */
  function note(m, t, n, tipo) {
    let lo = Math.max(0, t - 1 - n);
    if (tipo === INTERVALLO) lo = Math.min(lo, Math.max(0, t - 2));
    return m.slice(lo, t);
  }

  /* Le risposte possibili e, per ciascuna, quante carte favorevoli ci sono tra le
   * `ignote` (le carte non ricordate: valori U[r], semi S[s]). Per alta/bassa e
   * intervallo `pari` conta le carte uguali (al valore sul tavolo o agli estremi), che
   * valgono comunque: sono favorevoli a entrambe le risposte e non cambiano la scelta. */
  function opzioni(tipo, m, t, U, S) {
    const c = valore(m[t - 1]);
    const somma = (da, a) => { let s = 0; for (let r = da; r <= a; r++) s += U[r - 1]; return s; };
    if (tipo === HL) {
      const pari = U[c - 1];
      return [{ r: "alta", f: somma(c + 1, 13), pari }, { r: "bassa", f: somma(1, c - 1), pari }];
    }
    if (tipo === COLORE) {
      return [{ r: "rossa", f: S[0] + S[1] }, { r: "nera", f: S[2] + S[3] }];
    }
    if (tipo === SEME) {
      return [0, 1, 2, 3].map((s) => ({ r: s, f: S[s] }));
    }
    const [a, b] = estremi(m, t);
    const pari = a === b ? U[a - 1] : U[a - 1] + U[b - 1];
    return [{ r: "dentro", f: somma(a + 1, b - 1), pari },
      { r: "fuori", f: somma(1, a - 1) + somma(b + 1, 13), pari }];
  }

  function estremi(m, t) {
    const x = valore(m[t - 2]), y = valore(m[t - 1]);
    return [Math.min(x, y), Math.max(x, y)];
  }

  function ignote(conosciute) {
    const U = new Array(13).fill(4), S = new Array(4).fill(13);
    for (const k of conosciute) { U[valore(k) - 1]--; S[seme(k)]--; }
    return { U, S, tot: 52 - conosciute.length };
  }

  /* Valutazione: per ogni risposta la probabilita' di essere giusta secondo chi conosce
   * `conosciute` (Risultato 1: la prossima carta e' uniforme su quelle non ricordate). */
  function valuta(tipo, m, t, conosciute) {
    const { U, S, tot } = ignote(conosciute);
    const op = opzioni(tipo, m, t, U, S);
    for (const o of op) o.p = (o.f + (o.pari || 0)) / tot;
    return { op, tot };
  }

  /* La scelta del giocatore con memoria n: la risposta con piu' carte favorevoli; a
   * parita' risponde come il pesce rosso (come in treno.py). */
  function decidi(tipo, m, t, n) {
    const conosciute = note(m, t, n, tipo);
    const v = valuta(tipo, m, t, conosciute);
    const op = v.op, tav = m[t - 1];
    let scelta;
    if (tipo === HL) {
      const [al, ba] = op;
      scelta = al.f > ba.f || (al.f === ba.f && valore(tav) <= 7) ? al : ba;
    } else if (tipo === COLORE) {
      const [ro, ne] = op;
      scelta = ro.f > ne.f || (ro.f === ne.f && !rossa(tav)) ? ro : ne;
    } else if (tipo === SEME) {
      let best = -1, bs = null;
      for (const o of op) {
        const punt = o.f - (o.r === seme(tav) ? 0.5 : 0);
        if (punt > best) { best = punt; bs = o; }
      }
      scelta = bs;
    } else {
      const [de, fu] = op;
      scelta = de.f > fu.f ? de : fu;
    }
    return { scelta: scelta.r, p: scelta.p, op, tot: v.tot, pari: op[0].pari || 0,
      ricordate: conosciute.length };
  }

  /* La risposta e' giusta? Una carta dello stesso valore (alta/bassa) o uguale a un
   * estremo (intervallo) vale comunque. */
  function giusta(tipo, risposta, m, t) {
    const x = m[t], c = valore(m[t - 1]), v = valore(x);
    if (tipo === HL) return v === c || (risposta === "alta" ? v > c : v < c);
    if (tipo === COLORE) return (risposta === "rossa") === rossa(x);
    if (tipo === SEME) return risposta === seme(x);
    const [a, b] = estremi(m, t);
    if (v === a || v === b) return true;
    return risposta === "dentro" ? v > a && v < b : v < a || v > b;
  }

  /* Una partita tra due giocatori automatici (memorie na, nb), restituisce [pa, pb]. */
  function partitaAuto(m, Q, na, nb, iniziaA) {
    let turnoA = iniziaA, pa = 0, pb = 0;
    for (let t = 1; t <= 51; t++) {
      const n = turnoA ? na : nb;
      const ok = giusta(Q[t], decidi(Q[t], m, t, n).scelta, m, t);
      if (ok) { if (turnoA) pa++; else pb++; } else turnoA = !turnoA;
    }
    return [pa, pb];
  }

  /* Vittorie (pareggio = 1/2) del giocatore con memoria n contro il pesce rosso:
   * G mazzi, ciascuno giocato due volte scambiando chi comincia. */
  function controPesceRosso(n, tipi, G, rng) {
    let v = 0;
    for (let g = 0; g < G; g++) {
      const m = mescola(rng), Q = domande(tipi, rng);
      for (const inizia of [true, false]) {
        const [pa, pb] = partitaAuto(m, Q, n, 0, inizia);
        v += pa > pb ? 1 : pa === pb ? 0.5 : 0;
      }
    }
    return v / (2 * G);
  }

  const api = { HL, COLORE, SEME, INTERVALLO, NOMI, VALORI, SEMI, NOMI_SEMI,
    valore, seme, rossa, nome, mescola, domande, note, valuta, decidi, giusta, estremi,
    partitaAuto, controPesceRosso };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Treno = api;
})(this);
