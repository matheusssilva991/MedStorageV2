#!/usr/bin/env bash
set -euo pipefail

if [[ ! "$MONGO_APP_PASSWORD" =~ ^[A-Za-z0-9_-]{20,}$ ]]; then
  printf '%s\n' 'MONGO_APP_PASSWORD deve ter pelo menos 20 caracteres ASCII seguros para URI.' >&2
  exit 1
fi
if [[ "$MONGO_APP_PASSWORD" == "$MONGO_INITDB_ROOT_PASSWORD" ]]; then
  printf '%s\n' 'Use senhas diferentes para o administrador do MongoDB e a API.' >&2
  exit 1
fi

mongo() {
  mongosh 'mongodb://mongodb:27017/admin?directConnection=true' \
    --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" \
    --quiet --eval "$1"
}

for attempt in {1..40}; do
  if mongo '
    try {
      db.adminCommand({ replSetGetStatus: 1 });
    } catch (error) {
      if (error.codeName !== "NotYetInitialized") throw error;

      db.adminCommand({
        replSetInitiate: { _id: "rs0", members: [{ _id: 0, host: "mongodb:27017" }] },
      });
    }
    if (!db.hello().isWritablePrimary) quit(1);

    const appDb = db.getSiblingDB("medstorage");
    if (!appDb.getUser("medstorage_app")) {
      appDb.createUser({
        user: "medstorage_app",
        pwd: process.env.MONGO_APP_PASSWORD,
        roles: [{ role: "readWrite", db: "medstorage" }],
      });
    }
  '; then
    exit 0
  fi
  sleep 2
done

printf '%s\n' 'Falha ao inicializar o replica set e o usuário da API. Verifique as credenciais e o volume existente.' >&2
exit 1
