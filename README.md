# Treno Casuale · il gioco

Sito per giocare a Treno Casuale contro il computer. Basta aprire `index.html` nel
browser: niente server, niente installazioni, funziona anche offline.

```
index.html     pagina (impostazioni, tavolo, riepilogo finale)
style.css      grafica
js/gioco.js    regole e strategia del computer (le stesse di ../codice/treno.py)
js/app.js      interfaccia e svolgimento della partita
```

## Impostazioni
- **Memoria del computer** da 0 (pesce rosso: conosce solo la carta sul tavolo) a 50
  (ricorda tutto), con i livelli pronti Pesce rosso, Distratto (3), Attento (10),
  Elefante (25), Contatore (tutte).
- **Domande**: una o più tra *più alta o più bassa?*, *rossa o nera?*, *di che seme?*,
  *dentro o fuori?* (intervallo delle ultime due carte). A ogni carta se ne estrae una a caso
  tra quelle scelte; alla prima carta l'intervallo non è possibile.
- **Chi comincia**, **velocità** del computer e tre **aiuti**: tabella delle carte uscite,
  probabilità vere di ogni risposta, ragionamento del computer.
- **Quanto è forte?** Ogni volta che si cambiano memoria o domande, la pagina simula
  3000 partite di quell'avversario contro un pesce rosso.

## Regole
Chi indovina prende un punto e continua, chi sbaglia passa la mano; 51 domande, vince chi
ha più punti. Se esce una carta dello stesso valore di quella sul tavolo (alta/bassa) o di
uno dei due estremi (intervallo), la risposta vale comunque. Il computer con memoria n
sceglie la risposta con più carte favorevoli tra quelle che non ricorda; a parità risponde
come il pesce rosso.

A fine partita il riepilogo dice quante delle *tue* domande avrebbero indovinato, con le
stesse carte, un pesce rosso e un giocatore che ricorda tutto.

Tastiera: ↑/↓ alta/bassa, R/N rossa/nera, 1–4 ♥ ♦ ♣ ♠, D/F dentro/fuori.
