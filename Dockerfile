FROM docker.io/library/node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
      git ca-certificates curl openssh-client \
    && rm -rf /var/lib/apt/lists/*

RUN npm install -g netlify-cli

WORKDIR /app

# 8888 = netlify dev (proxy), 3000 = Next.js
EXPOSE 8888 3000

CMD ["bash"]
