# The language model of the stack: a stand-in for OpenRouter's chat-completions API.
# Node runs the TypeScript file directly: nothing is compiled, nothing is installed.
FROM node:24-alpine

WORKDIR /home/app

COPY server.ts ./

# Not root: it only listens, and keeps what it was sent in memory.
USER node

EXPOSE 8080

CMD ["node", "server.ts"]
