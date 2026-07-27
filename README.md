# Manufacturing ERP System

A full-stack Manufacturing Order Processing & Production Management System built using the MERN stack.

## Prerequisites

Make sure the following software is installed:

- Node.js (v18 or later)
- npm
- MongoDB Community Edition or MongoDB Atlas
- Git

---

## Clone the Repository

```bash
git clone <repository-url>
cd manufacturing-erp
```

---

# Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the backend directory:

```env
PORT=5000

MONGODB_URI=mongodb://localhost:27017/manufacturing_erp

JWT_ACCESS_SECRET=your_access_secret

JWT_REFRESH_SECRET=your_refresh_secret

ACCESS_TOKEN_EXPIRE=15m

REFRESH_TOKEN_EXPIRE=7d
```

Start the backend server:

```bash
npm run dev
```

The backend will be available at:

```
http://localhost:5000
```

---

# Frontend Setup

Open a new terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

Start the frontend application:

```bash
npm run dev
```

The frontend will be available at:

```
http://localhost:3000
```

---

# Running the Application

1. Start MongoDB.
2. Start the backend server.
3. Start the frontend server.
4. Open your browser and navigate to:

```
http://localhost:3000
```

---

# Build for Production

## Backend

```bash
npm start
```

## Frontend

```bash
npm run build
npm start
```

---

# Troubleshooting

### MongoDB Connection Error

- Verify MongoDB is running.
- Check the `MONGODB_URI` value in the `.env` file.

### Backend Not Starting

- Ensure all dependencies are installed:

```bash
npm install
```

- Verify the `.env` file is correctly configured.

### Frontend Cannot Connect to Backend

- Ensure the backend is running on port **5000**.
- Verify `NEXT_PUBLIC_API_URL` in `.env.local`.

### Port Already in Use

Change the application port in the corresponding `.env` file or stop the process using the occupied port.

---

# Tech Stack

**Frontend**
- Next.js
- React
- Zustand
- Axios

**Backend**
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- bcrypt
