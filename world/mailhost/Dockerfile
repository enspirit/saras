# A mail host of the stack: a stand-in for Google's sign-in and for what it says of a mailbox.
# Node runs the TypeScript file directly: nothing is compiled, nothing is installed.
FROM node:24-alpine

WORKDIR /home/app

COPY server.ts ./

# Not root: it only listens, and keeps nothing.
USER node

CMD ["node", "server.ts"]
