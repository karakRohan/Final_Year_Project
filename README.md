# ✈️ Gather – Group Flight Booking Platform

**One Journey. One Group. One Booking.**

Gather is a collaborative group flight booking platform designed to make group travel planning simple, organized, and convenient. It allows friends, families, and colleagues to plan trips together, explore flight options, coordinate travel preferences, and manage group bookings from a single platform.

Instead of managing separate bookings and coordinating through multiple conversations, Gather brings the entire group travel experience into one place.

---

## 🌟 Key Features

### 👤 User Authentication
- Secure user registration and login.
- JWT-based authentication.
- User profile management.
- Role-based access control.

### ✈️ Flight Search & Discovery
- Search flights by source and destination.
- Select departure and return dates.
- Filter flights based on price, duration, and airlines.
- View detailed flight information.

### 👥 Group Travel Management
- Create and manage group trips.
- Invite members using shareable invitation links.
- Join existing group trips.
- View group members and their travel preferences.
- Manage group travel activities.

### 🤝 Collaborative Flight Booking
- Explore flight options together.
- Share and compare selected flights.
- Coordinate travel preferences.
- Manage booking details for multiple passengers.
- Track group booking status.

### 💳 Payment Management
- Secure payment integration.
- Track individual and group payment status.
- Manage booking transactions.
- Payment confirmation and booking receipts.

### 🎫 Booking & E-Ticket Management
- View upcoming and previous bookings.
- Generate booking confirmations.
- Access passenger and flight details.
- Download electronic tickets.

### 🛠️ Admin Dashboard
- Manage registered users.
- Manage flight information.
- Monitor group bookings.
- Track booking and payment activities.

---

## 🧰 Tech Stack

| Category | Technology |
|---|---|
| Frontend | React.js |
| Styling | Tailwind CSS |
| Backend | Node.js |
| Backend Framework | Express.js |
| Database | MongoDB |
| Authentication | JWT |
| API | REST API |
| Payment Gateway | Razorpay |
| Version Control | Git & GitHub |
| Deployment | Vercel & Render |

---

## 📁 Project Structure

```text
Gather/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── hooks/
│   │   ├── context/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── app.js
│   ├── server.js
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## ⚙️ Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/Gather.git
```

### 2. Navigate to Project Directory

```bash
cd Gather
```

### 3. Setup Frontend

```bash
cd client
npm install
npm run dev
```

### 4. Setup Backend

Open another terminal:

```bash
cd server
npm install
npm run dev
```

---

## 🔐 Environment Variables

Create a `.env` file inside the server directory.

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173
RAZORPAY_KEY_ID=your_razorpay_key
RAZORPAY_KEY_SECRET=your_razorpay_secret
```

Never commit your `.env` file or expose secret credentials publicly.

---

## 🔄 Application Workflow

1. A user registers or logs into Gather.
2. The user creates a group trip.
3. Other members join through an invitation link.
4. Group members explore available flights.
5. Members coordinate their preferred flight options.
6. The group finalizes its travel plan.
7. Passengers complete their booking and payment process.
8. Booking confirmations and e-tickets become available.

---

## 🎯 Project Objectives

- Simplify group flight booking.
- Reduce communication gaps during group travel planning.
- Provide a centralized platform for collaborative trip management.
- Improve transparency in group booking and payment tracking.
- Create a smooth and user-friendly travel experience.

---

## 🔮 Future Enhancements

- AI-powered flight recommendations.
- Smart group preference matching.
- Real-time group chat.
- Multi-city flight booking.
- Automated travel itinerary generation.
- Live flight status tracking.
- Mobile application support.

---

## 👨‍💻 Contributors

Developed as a Final Year B.Tech Computer Science & Engineering Project.

**Project Name:** Gather  
**Project Type:** Group Flight Booking Platform  
**Category:** Full Stack Web Application  
**Architecture:** MERN Stack

---

👨‍💻 Contributors

Developed by the project team as part of the Final Year B.Tech Computer Science & Engineering curriculum.

Project: Gather – Group Flight Booking Platform

---


## 📄 License

This project is developed for educational and academic purposes.
