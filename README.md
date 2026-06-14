# 🚀 ChatSphere

## Cloud-Native Real-Time Chat Application on Microsoft Azure

ChatSphere is a full-stack, cloud-native, WhatsApp-style real-time chat application built using a microservices architecture and deployed on Microsoft Azure. The platform enables users to register, search for other users, chat in real time, share files and images, manage profile settings, and receive instant notifications using Socket.IO.

The project demonstrates end-to-end cloud application development, including containerization, Kubernetes orchestration, CI/CD automation, monitoring, security hardening, and scalable microservices deployment.

---

## ✨ Features

### User Management

* User registration with:

  * Username
  * Email
  * Phone Number
  * Date of Birth
  * Password
* Secure JWT-based authentication
* Login and logout functionality
* Profile management
* Profile picture upload
* Online/Offline status
* Last Seen tracking

### Real-Time Chatting

* One-to-one private chat rooms
* Instant message delivery using Socket.IO
* Typing indicators
* Read receipts
* Conversation history
* User search functionality
* Recent conversations sidebar

### Media Sharing

* Image sharing
* File uploads
* Inline image previews
* Downloadable file attachments

### Notifications

* Browser notifications
* Real-time event notifications
* Service Bus-based notification processing

### Security

* JWT Authentication
* Password hashing using bcrypt
* Azure Key Vault integration
* SQL Injection protection
* Rate limiting using NGINX Ingress

---

# 🏗 Architecture

ChatSphere follows a microservices architecture consisting of four backend services:

## 1. Auth Service (Port 3001)

Responsibilities:

* User Registration
* Login
* Logout
* Profile Management
* User Search
* Online Status Tracking

Database:

* Azure SQL Database

---

## 2. Chat Service (Port 3002)

Responsibilities:

* Send Messages
* Receive Messages
* Real-Time Communication
* Typing Indicators
* Read Receipts
* Socket.IO Server

Database:

* Azure Cosmos DB

Messaging:

* Azure Service Bus

---

## 3. Notification Service (Port 3003)

Responsibilities:

* Consume Service Bus Messages
* Generate Notifications
* Event Processing

Messaging:

* Azure Service Bus

---

## 4. File Service (Port 3004)

Responsibilities:

* File Uploads
* Image Uploads
* Profile Picture Uploads

Storage:

* Azure Blob Storage

---

# ☁ Azure Services Used

| Service                        | Purpose                  |
| ------------------------------ | ------------------------ |
| Azure Kubernetes Service (AKS) | Container orchestration  |
| Azure Container Registry (ACR) | Docker image storage     |
| Azure SQL Database             | User information storage |
| Azure Cosmos DB                | Chat message storage     |
| Azure Service Bus              | Service communication    |
| Azure Blob Storage             | File and image storage   |
| Azure Key Vault                | Secret management        |
| Azure Static Web Apps          | Frontend hosting         |
| Azure Monitor                  | Monitoring               |
| Grafana                        | Visualization            |
| Prometheus                     | Metrics collection       |

---

# 🛠 Technology Stack

## Frontend

* React.js
* React Router DOM
* Axios
* Socket.IO Client
* Emoji Picker React
* Browser Notification API

## Backend

* Node.js
* Express.js
* Socket.IO
* JWT Authentication
* bcryptjs
* Multer

## Databases

* Azure SQL Database
* Azure Cosmos DB

## DevOps & Infrastructure

* Docker
* Kubernetes
* Azure DevOps
* Helm
* NGINX Ingress Controller
* Azure Container Registry

---

# 📂 Project Structure

```text
ChatSphere
│
├── frontend
│
├── auth-service
│
├── chat-service
│
├── notification-service
│
├── file-service
│
├── k8s
│   ├── auth-service.yaml
│   ├── chat-service.yaml
│   ├── notification-service.yaml
│   ├── file-service.yaml
│   └── ingress.yaml
│
├── azure-pipelines.yml
│
└── README.md
```

---

# 🔄 Application Workflow

1. User registers through the React frontend.
2. Auth Service stores user details in Azure SQL.
3. User logs in and receives a JWT token.
4. Users search for other users.
5. Private chat rooms are created automatically.
6. Messages are exchanged through Socket.IO.
7. Chat history is stored in Azure Cosmos DB.
8. Files and images are uploaded to Azure Blob Storage.
9. Notifications are processed through Azure Service Bus.
10. AKS hosts all backend services behind NGINX Ingress.

---

# 🚀 CI/CD Pipeline

Azure DevOps Pipeline performs:

1. Source Code Checkout
2. Docker Image Build
3. Push Images to Azure Container Registry
4. Deploy to AKS
5. Update Kubernetes Resources
6. Verify Deployment Status

---

# 📊 Monitoring

Monitoring is implemented using:

* Prometheus
* Grafana
* Azure Monitor

Metrics monitored:

* CPU Usage
* Memory Usage
* Pod Health
* Service Availability
* Cluster Performance

---

# 🧪 Testing Performed

* Infrastructure Testing
* CI/CD Pipeline Testing
* Networking & Ingress Testing
* Authentication Testing
* Database Integration Testing
* File Upload Testing
* Notification Testing
* Monitoring Validation
* Security Testing
* End-to-End Frontend Testing
* Real-Time Multi-User Testing
* Production Smoke Testing

---

# 🔒 Security Features

* JWT Authentication
* bcrypt Password Hashing
* Azure Key Vault Secrets
* Parameterized SQL Queries
* NGINX Rate Limiting
* HTTPS using Let's Encrypt
* Managed Identity Authentication

---

# 📈 Future Enhancements

* Group Chat Support
* Voice Calling
* Video Calling
* Sticker Packs
* Push Notifications
* React Native Mobile App
* Message Editing
* Message Deletion
* Message Forwarding
* Horizontal Pod Autoscaling (HPA)
* Automated Testing Pipeline

---

# 🎯 Key Learning Outcomes

This project demonstrates practical experience with:

* Cloud Computing
* Microsoft Azure
* Kubernetes (AKS)
* Docker Containerization
* Microservices Architecture
* DevOps CI/CD
* Azure SQL & Cosmos DB
* Real-Time Communication using Socket.IO
* Monitoring & Observability
* Security Best Practices
* Full-Stack Development

---

## 👨‍💻 Author

**Kiran Kumar Katta**

Cloud | Azure | DevOps | Kubernetes | Full-Stack Development

---

## ⭐ ChatSphere

A production-style cloud-native chat application showcasing modern Azure, Kubernetes, DevOps, and real-time communication technologies.
