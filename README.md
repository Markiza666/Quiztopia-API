
# 🚀 Quiztopia Serverless API

💡 Best Practice for Quiztopia API

This repository hosts the backend for the **Quiztopia** application, implemented as a scalable and cost-effective **Serverless API**. The project is built using the **Serverless Framework** on **AWS**.

## 📐 Architecture Overview

The API leverages a pure Serverless architecture designed for high scalability and minimal operational cost ("pay-per-execution").

* **Serverless Framework (v3):** Used for Infrastructure as Code (IaC), managing deployment of all resources.
* **AWS Lambda & API Gateway:** Core compute layer, where each endpoint is managed by a distinct Lambda function, ensuring fast, isolated execution.
* **AWS DynamoDB:** The primary data store, chosen for its non-relational, highly scalable nature, perfectly complementing the Serverless approach.

### Key Features

* **Token-Based Authentication:** Uses JWT (JSON Web Tokens) for securing endpoints.
* **Single-Table Design:** Efficiently models all data (Users, Quizzes, Scores) within a single DynamoDB table.
* **Structured Handlers:** Implements **Middy** middleware for clean handling of JSON body parsing and consistent error responses.

## 🛠️ Getting Started

Follow these steps to set up the project locally.

### Prerequisites

* Node.js (v20+)
* AWS CLI configured with credentials (targeting the `eu-north-1` region).
* Your local `.env` file containing necessary secrets (e.g., `JWT_SECRET`).

### Installation

Clone the repository:

```bash
    git clone[Your Repo URL Here]
    cd quiztopia-api
```

Install all project dependencies:

```bash
    npm install
```

### Local Development

To run the API locally using `serverless-offline` (requires appropriate plugin setup in `serverless.yml`):

```bash
npm start
```

# Server should start on http://localhost:3000
Deployment
To deploy the API to the development stage (dev) on AWS:

```bash
npm run deploy:dev
```
💾 Data Modeling (DynamoDB)

The project utilizes a **Single-Table Design** to minimize data lookups and maximize performance.

|         Attribute      |                   Role                     |             Example Value                                                                |
|          :---          |                                            |                 :---                                                                     |
| **PK** (Partition Key) | Primary entity identifier                  |             `USER#123`, `QUIZ#ABC`                                                       |
| **SK** (Sort Key)      | Secondary entity identifier / relationship |             `PROFILE`, `QUESTION#1`                                                      |
| **GSI1PK/SK**          | Global Secondary Index for querying        | Used to efficiently retrieve Leaderboard data (`QUIZ#[ID]` as PK, `SCORE#[Value]` as SK) |


## 📝 API Endpoints

| Path | Method | Description | Authentication Required |
| :--- | :--- | :--- | :--- |
| `/signup` | `POST` | Registers a new user. | No |
| `/login` | `POST` | Authenticates user and returns JWT. | No |
| `/quizzes` | `POST` | Creates a new quiz. | Yes |
| `/quizzes` | `GET` | Retrieves a list of available quizzes. | No |
| `/quizzes/{quizId}` | `GET` | Retrieves detailed information for a specific quiz. | No |
| `/leaderboard/{quizId}` | `POST` | Registers a user's final score. | Yes |
| `/leaderboard/{quizId}` | `GET` | Retrieves the top scores for the specified quiz. | No |
