// Сброс и повторное наполнение базы: услуги, мастера, клиенты, записи, сообщения.
// Запуск: npm run seed
import {
  db,
  seedAdmin,
  seedCatalog,
  seedClient,
  seedDemoContent,
} from "./db.js";

db.exec("PRAGMA foreign_keys = OFF");
try {
  db.exec(`
    DELETE FROM bookings;
    DELETE FROM messages;
    DELETE FROM client_sessions;
    DELETE FROM sessions;
    DELETE FROM clients;
    DELETE FROM services;
    DELETE FROM masters;
    DELETE FROM settings;
  `);
} finally {
  db.exec("PRAGMA foreign_keys = ON");
}

seedAdmin();
const catalog = seedCatalog({ force: true });
seedClient({ force: true });
seedDemoContent({ force: true });

console.log(
  `База пересоздана: ${catalog} записей каталога, демо-клиент и записи. ` +
    "Администратор: admin / admin123. Клиент: +79001234567 / client123.",
);
