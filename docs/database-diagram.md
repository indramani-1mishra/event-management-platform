# Database Design & Relationship Diagram

This document describes the six MongoDB collections powering the Event Management & Registration Platform, how they relate to each other, and why each field uses **ObjectId references** or **embedded documents**.

## Entity-Relationship Diagram

```mermaid
erDiagram
    ORGANIZATION ||--o{ EVENT : "owns (1:N)"
    ORGANIZATION ||--o{ REGISTRATION : "scopes tenant queries (1:N)"
    EVENT ||--|| LANDING_PAGE : "has custom page (1:1)"
    EVENT ||--|| REGISTRATION_FORM : "has dynamic form (1:1)"
    EVENT ||--o{ TICKET_CATEGORY : "offers tiers (1:N)"
    EVENT ||--o{ REGISTRATION : "receives (1:N)"
    TICKET_CATEGORY ||--o{ REGISTRATION : "allocates seat (1:N)"

    ORGANIZATION {
        ObjectId _id PK
        string name
        string email UK
        string phone
        string password "select: false"
        string logo
        string description
        boolean isActive
        date createdAt
        date updatedAt
    }

    EVENT {
        ObjectId _id PK
        ObjectId organizationId FK
        string name
        string slug UK
        string description
        string category
        date eventDate
        string startTime
        string endTime
        string locationType "online | offline"
        object venue "embedded"
        object organizerDetails "embedded"
        object contactInformation "embedded"
        string banner
        string logo
        string status "draft | published | cancelled"
        boolean isRegistrationClosed
        number maxRegistrations
        date createdAt
        date updatedAt
    }

    LANDING_PAGE {
        ObjectId _id PK
        ObjectId eventId FK,UK
        string template "modern | classic | minimal"
        object theme "embedded colors & font"
        array sections "embedded ordered sections"
        date createdAt
        date updatedAt
    }

    REGISTRATION_FORM {
        ObjectId _id PK
        ObjectId eventId FK,UK
        array fields "embedded ordered fields"
        date createdAt
        date updatedAt
    }

    TICKET_CATEGORY {
        ObjectId _id PK
        ObjectId eventId FK
        string name
        string description
        number quantity
        number registeredCount
        date registrationStart
        date registrationEnd
        boolean isActive
        date createdAt
        date updatedAt
    }

    REGISTRATION {
        ObjectId _id PK
        ObjectId eventId FK
        ObjectId organizationId FK
        ObjectId ticketCategoryId FK
        string registrationId UK
        string participantName
        string participantEmail
        string participantPhone
        object participantDetails "dynamic form values"
        string status "confirmed | cancelled"
        date createdAt
        date updatedAt
    }
```

## Collection Relationships

1. **Organization -> Event (1:N):** Each organization owns zero or more events via `Event.organizationId`.
2. **Event -> LandingPage (1:1):** Each event has at most one `LandingPage` document enforced by a unique index on `LandingPage.eventId`.
3. **Event -> RegistrationForm (1:1):** Each event has at most one `RegistrationForm` document enforced by a unique index on `RegistrationForm.eventId`.
4. **Event -> TicketCategory (1:N):** Each event can offer multiple free ticket tiers (e.g. General, Student, VIP) with unique category names per event (`{ eventId, name }`).
5. **Event & TicketCategory -> Registration (1:N):** Every participant registration links to an `eventId` and a `ticketCategoryId`, and stores `organizationId` so dashboard queries and multi-tenant authorization checks are fast without extra joins.

## Embedded Documents vs. References

| Data | Strategy | Why |
| :--- | :--- | :--- |
| `Event.venue`, `organizerDetails`, `contactInformation` | **Embedded** | Always loaded and edited together with the event; small, bounded size. |
| `LandingPage.theme` & `LandingPage.sections` | **Embedded** | Sections are reordered, added, edited, and rendered together on one page load. Keeping them in one document avoids extra joins and guarantees atomic page updates. |
| `RegistrationForm.fields` | **Embedded** | Form fields are rendered and validated together as one schema per event. |
| `Registration.participantDetails` | **Embedded (`Mixed`)** | Every event defines custom dynamic fields, so a flexible key-value map avoids rigid schema changes while indexed `participantName`, `participantEmail`, and `participantPhone` support fast search and duplicate checks. |
| `Event`, `TicketCategory`, `Registration`, `LandingPage`, `RegistrationForm` | **ObjectId References** | `Registration` grows unboundedly as participants sign up (16 MB MongoDB document limit would break if embedded in `Event`), and `LandingPage`/`RegistrationForm` are kept separate from `Event` so listing events on the dashboard stays lightweight. |

## Key Indexes

- **Organization:** `{ email: 1 }` (`unique`)
- **Event:** `{ slug: 1 }` (`unique`), `{ organizationId: 1, status: 1, eventDate: 1 }`, `{ organizationId: 1, createdAt: -1 }`
- **LandingPage:** `{ eventId: 1 }` (`unique`)
- **RegistrationForm:** `{ eventId: 1 }` (`unique`)
- **TicketCategory:** `{ eventId: 1, isActive: 1 }`, `{ eventId: 1, name: 1 }` (`unique`)
- **Registration:** `{ registrationId: 1 }` (`unique`), `{ organizationId: 1, createdAt: -1 }`, `{ eventId: 1, ticketCategoryId: 1 }`, `{ eventId: 1, createdAt: -1 }`, and partial unique `{ eventId: 1, participantEmail: 1 }` (`status: 'confirmed'`, `participantEmail: { $type: 'string' }`) to prevent duplicate active registrations per email per event.
