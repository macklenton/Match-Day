# MATCHDAY 
### Experience Kenyan Football. Live.

MATCHDAY is a web-based football ticketing platform designed to make attending Kenyan football matches easier, faster, and more convenient. It connects football supporters with upcoming fixtures, stadium seating, online ticket booking, and digital tickets.

The platform focuses on Kenyan football and aims to improve the matchday experience for both supporters and administrators through a modern, secure, and user-friendly system.

---

## Project Overview

Buying football tickets should not be complicated. MATCHDAY provides a central platform where supporters can explore scheduled matches, select seats, initiate payments, and access their tickets after payment verification.

Administrators have a dedicated dashboard for managing matches, reviewing payments, monitoring platform activity, and using an AI assistant for administrative support.

## Key Features

### Customer Features
- **Explore Matches:** Browse scheduled Kenyan football fixtures.
- **Stadium Selection:** View available stadium information.
- **Interactive Seat Selection:** Choose seats and view their availability.
- **Booking Management:** Create bookings and reserve selected seats during the payment process.
- **M-Pesa Integration:** Initiate payments through Safaricom Daraja STK Push.
- **Digital Tickets:** Access verified tickets with QR codes.
- **Payment History:** View previous payment records.
- **Customer Dashboard:** Manage tickets, bookings, payments, and profile information.

### Administration Features
- **Admin Dashboard:** View platform statistics and administrative information.
- **Match Management:** Create and manage football fixtures.
- **Payment Management:** Review pending payments and payment evidence.
- **Manual Payment Verification:** Approve verified payments before ticket issuance.
- **AI Assistant:** Provide administrative assistance and help summarize unresolved customer issues.
- **Payment Reconciliation:** Support investigation of uncertain or incomplete payment callbacks.

### Security and Reliability
- Firebase Authentication for user authentication.
- Role-based administrative access.
- Firebase Firestore for persistent application data.
- Backend validation of bookings and ticket prices.
- Seat locking to reduce double-booking.
- Payment verification before final ticket issuance.
- QR-token-based ticket identification.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend user interface |
| Vite | Development server and build tool |
| Tailwind CSS | Styling and responsive layouts |
| Lucide React | Interface icons |
| Node.js | Backend runtime |
| Express.js | REST API |
| Firebase Authentication | User authentication |
| Cloud Firestore | Database |
| Firebase Admin SDK | Secure backend Firebase operations |
| Safaricom Daraja API | M-Pesa STK Push integration |
| OpenRouter API | AI assistant integration |
| Vercel | Deployment |

---

## How MATCHDAY Works

1. A supporter creates an account or logs in.
2. The supporter explores available Kenyan football matches.
3. The supporter selects a match and chooses available seats.
4. MATCHDAY creates a booking and temporarily locks the selected seats.
5. The supporter initiates payment using M-Pesa.
6. The payment is recorded and awaits verification.
7. An administrator reviews and verifies the payment.
8. Once approved, MATCHDAY confirms the booking and issues a digital ticket with a QR code.

---

## Project Structure

The project is organized into frontend and backend components.

```text
MATCHDAY/
│
├── backend/
│   ├── ai/
│   │   └── aiRoutes.js
│   ├── firebaseAdmin.js
│   └── server.js
│
├── src/
│   ├── assets/
│   │   ├── components/
│   │   │   ├── admin/
│   │   │   └── customer/
│   │   └── firebase/
│   │
│   ├── pages/
│   ├── App.jsx
│   └── main.jsx
│
├── public/
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

---

## Getting Started

Follow these instructions to run MATCHDAY locally.

### 1. Prerequisites

Install the following:

- Node.js
- npm
- Git
- A Firebase project
- A Safaricom Daraja developer account for M-Pesa integration
- An OpenRouter API key for AI functionality

### 2. Clone the Repository

```bash
git clone https://github.com/macklenton/Match-Day.git
```

Navigate into the project:

```bash
cd matchDay
```

### 3. Install Frontend Dependencies

```bash
npm install
```

### 4. Install Backend Dependencies

```bash
cd backend
npm install
```

Return to the project root when finished:

```bash
cd ..
```

### 5. Configure Environment Variables

Create the required environment files using the variable names expected by your existing frontend and backend configuration.

For the AI assistant, configure:

```env
OPENROUTER_API_KEY=your_openrouter_api_key
OPENROUTER_MODEL=openai/gpt-4o-mini
```

Configure the Safaricom Daraja credentials, callback URL, Firebase Admin credentials, and other required backend settings according to your local configuration.

### 6. Start the Backend

From the project root:

```bash
cd backend
npm run dev
```

If your backend does not define a `dev` script, use the start command configured in its `package.json`.

### 7. Start the Frontend

Open another terminal at the project root:

```bash
npm run dev
```

Vite will display the local development URL, normally:

```text
http://localhost:5173
```

The backend normally runs at:

```text
http://localhost:5000
```

---

## Payment and Ticket Verification

MATCHDAY uses a controlled payment-verification workflow.

- Customers initiate M-Pesa payments.
- Payment callbacks are received and recorded by the backend.
- Payments requiring verification remain pending.
- Administrators review payment evidence.
- Approved payments lead to confirmed bookings and digital ticket issuance.

The M-Pesa integration should be tested in the Safaricom Daraja sandbox before production credentials and live payments are enabled.

---

## Deployment

The frontend is configured for deployment using Vercel.

Before deploying:

1. Configure the required environment variables in the deployment project.
2. Confirm that Firebase configuration is correct.
3. Configure the backend API and production callback URL.
4. Verify backend CORS settings.
5. Test authentication, booking, payment callbacks, and ticket verification.
6. Run a production build.

Build the frontend:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

---

## Future Improvements

Potential areas for further development include:

- Advanced ticket-sales analytics and visual reports.
- More detailed match and stadium information.
- Automated payment reconciliation improvements.
- Enhanced QR ticket scanning and stadium entry validation.
- Email and SMS booking notifications.
- Improved AI-generated administrative insights.
- Expansion to additional Kenyan football competitions and clubs.

---

## Project Purpose

MATCHDAY was developed as a Business Computing project to demonstrate how modern web technologies, database systems, authentication, payment integrations, and artificial intelligence can be combined to solve a real-world problem in the Kenyan sports industry.

The project aims to contribute to the digital transformation of football ticketing by making match attendance more accessible, organized, and convenient.

---

## Author

**Developed by:** [Macklenton]  
**Institution:** Zindua School  
**Programme:** Software Engineering

---
