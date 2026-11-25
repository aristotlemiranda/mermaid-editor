# Network Access Changelog

## Unreleased

- Added: Start with `--host auto` to serve the editor over IPv4 and print the current network URLs without entering an IP address. The default startup continues to listen on localhost.
- Added: Start with `--https` to create a persistent local certificate authority and serve the workspace over TLS. The server reissues its certificate when detected IP addresses change, so clients only need to trust the authority once.
- Security: Network requests must use the address that received the connection, and requests with an Origin header must match that address and port.
- Security: HTTPS sessions use Secure cookies and validate the HTTPS origin for sign-in and other requests.
