# FraudWatch — détection de fraude bancaire

Application de supervision de transactions bancaires : dashboard, liste des transactions,
analyse de fraude par modèle Random Forest et historique des prédictions.

| Composant | Technologie | Port |
|---|---|---|
| `frontend/` | React 19, TypeScript, Vite, MUI | 3000 |
| `backend/` | Spring Boot 3.2 (Java 17+), Spring Data MongoDB | 8081 |
| `ml-service/` | FastAPI, scikit-learn (Random Forest) | 8000 |
| Base de données | MongoDB (`fraudwatch_bigdata`) | 27017 |

## Prérequis

- Java 17 ou plus (Maven est fourni par `mvnw`)
- Node.js 18 ou plus
- Python 3.10 ou plus
- MongoDB (facultatif, voir « Mode démo »)

## Lancer le projet

Ouvrir un terminal par service, depuis la racine du projet.

**1. MongoDB** (si installé) : le démarrer sur `localhost:27017`.

**2. Service ML**
```bash
cd ml-service
pip install -r requirements.txt
python -m uvicorn main:app --port 8000
```
La version de scikit-learn (1.6.1) est imposée : le modèle `random_forest_fraud.pkl` a été
entraîné avec elle.

**3. Backend**
```bash
cd backend
./mvnw spring-boot:run        # Windows : mvnw.cmd spring-boot:run
```
Vérification : http://localhost:8081/api/health

**4. Frontend**
```bash
cd frontend
npm install
npm run dev
```
Ouvrir http://localhost:3000

## Mode démo et vraies données

Le dataset n'est **pas** dans le dépôt (CSV de 5 Go, 15 millions de lignes).

- Si la collection `transactions` est vide, ou si MongoDB n'est pas lancé, le backend passe
  automatiquement en **mode démo** et affiche des données fictives. Tout le reste fonctionne.
- Pour utiliser de vraies données, importer dans la base `fraudwatch_bigdata` une collection
  `transactions` avec les champs `transaction_id`, `customer_id`, `segment`, `customer_type`,
  `is_fraud`, `transaction_amount`, `transaction_amount_bin`, `avg_amount_deviation_sigma`
  et `timestamp`.
- L'historique des prédictions est stocké dans la collection `prediction_history` ; il demande un
  MongoDB qui tourne.

## Configuration

| Variable | Rôle | Défaut |
|---|---|---|
| `SPRING_DATA_MONGODB_URI` | URI MongoDB du backend | `mongodb://localhost:27017/fraudwatch_bigdata` |
| `VITE_API_BASE_URL` (dans `frontend/.env`) | URL du backend | `http://localhost:8081` |
| `ml.service.url` (`application.properties`) | URL du service ML | `http://localhost:8000` |

## Tests

```bash
cd backend && ./mvnw test
cd frontend && npm run build
```

## Structure

```
backend/      API REST (contrôleurs, services, accès MongoDB)
frontend/     interface React
ml-service/   API de prédiction (modèle Random Forest)
```
