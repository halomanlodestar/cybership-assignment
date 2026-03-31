<!-- @format -->

# API Clients

Used for communicating with external APIs, such as Shipment Providers like UPS.

These act as an HTTP layer interface and are responsible for:

- Making HTTP requests to external APIs.
- Handling authentication (e.g., acquiring and refreshing tokens).
- Parsing raw API responses and errors into a format that can be used by the rest of the application.
