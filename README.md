# TP noté 2 — Sondage en direct

Dépôt Git : https://github.com/Escanor-dev95/web-temps-reel-tp-2

## Lancement

```sh
docker compose up --build -d
```

Participant : http://localhost:3000
Animateur : http://localhost:3000/admin.html
Token animateur de test : `change-me` (voir `.env.example` pour le personnaliser via un fichier `.env`)

## Événements socket.io

| Événement | Sens | Description |
|---|---|---|
| `rooms:list` | serveur → client | Liste des salles disponibles |
| `room:join` | client → serveur | Rejoint une salle (quitte l'ancienne) |
| `room:leave` | client → serveur | Quitte la salle actuelle |
| `room:participants` | serveur → client | Pseudos présents dans la salle |
| `poll:open` (admin) | client → serveur | Ouvre un sondage dans une salle (question, choix) |
| `poll:open` | serveur → client | Sondage ouvert dans la salle, avec les résultats actuels |
| `poll:vote` | client → serveur | Vote pour un choix du sondage en cours |
| `poll:results` | serveur → client | Résultats mis à jour après un vote accepté |
| `poll:close` (admin) | client → serveur | Clôt le sondage ouvert d'une salle |
| `poll:close` | serveur → client | Résultats finaux du sondage |

## Exigences

- F1 à F10 : terminées.
- B1 à B4 : non réalisées.
