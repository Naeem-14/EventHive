# EventHive - Event & Ticket Booking Platform

A scalable, modular backend platform for managing community events, ticket reservations with seat-count inventory, and role-based event organization.

## Links

- [GitHub Repo](https://github.com/Naeem-14/EventHive.git)
- [Live Deployment](https://event-hive-lake.vercel.app/)
- [Interview Video](https://github.com)

## Tech Stack

- **Runtime:** Node.js
- **Language:** Typescript
- **Framework:** Express
- **Database:** PostgreSQL
- **Security:** bcrypt
- **Auth:** jsonwebtoken
- **Validation:** zod

## Structure

```text
├── README.md
├── .env
├── package.json
├── tsconfig.json
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   ├── db.ts
    │   └── env.ts
    ├── middleware/
    │   ├── auth.ts
    │   ├── globalErrorHandler.ts
    │   └── index.d.ts
    ├── types/
    │   └── index.ts
    ├── utils/
    │   ├── AppError.ts
    │   └── sendResponse.ts
    └── modules/
        ├── auth/
        │   ├── auth.routes.ts
        │   ├── auth.controller.ts
        │   ├── auth.service.ts
        │   └── auth.schemas.ts
        ├── event/
        │   ├── event.routes.ts
        │   ├── event.controller.ts
        │   ├── event.services.ts
        │   └── event.schemas.ts
        └── booking/
            ├── booking.routes.ts
            ├── booking.controller.ts
            ├── booking.services.ts
            └── booking.schemas.ts
```
