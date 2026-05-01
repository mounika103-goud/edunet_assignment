# Team Task Manager - Backend

This is the Node.js/Express backend for the Team Task Manager application. It provides a RESTful API with MongoDB integration, JWT authentication, and Role-Based Access Control (Admin vs Member).

## Requirements
- Node.js (v14+)
- MongoDB (running locally or a MongoDB Atlas URI)

## Setup Instructions

1. **Install Dependencies**
   Navigate to the `backend` directory and run:
   ```bash
   npm install
   ```

2. **Environment Variables**
   Rename `.env.example` to `.env` and update the values. 
   ```bash
   cp .env.example .env
   ```
   *Make sure your `MONGO_URI` points to a running MongoDB instance.*

3. **Run the Server**
   To start the server in development mode (with nodemon):
   ```bash
   npm run dev
   ```
   To start the server in production mode:
   ```bash
   npm start
   ```

The server will start on port 5000 (or the port specified in your `.env` file).

## API Endpoints

### Auth
- `POST /api/auth/signup` - Register a new user
- `POST /api/auth/login` - Authenticate user & get token

### Projects
- `POST /api/projects` - Create a project (Admin only)
- `GET /api/projects` - Get projects (Admin gets all, Members get their assigned projects)
- `PUT /api/projects/:id/members` - Add/remove members (Admin only)

### Tasks
- `POST /api/tasks` - Create a task (Admin only)
- `GET /api/tasks` - Get tasks (Supports pagination `?page=1&limit=10` and filtering `?projectId=...&status=...`)
- `PUT /api/tasks/:id` - Update a task (Admin can update all fields, Members can only update the status of tasks assigned to them)
