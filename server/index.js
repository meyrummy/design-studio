// Точка входа сервера
import { config } from './config.js';
import { createApp } from './app.js';

createApp().listen(config.port, (error) => {
  if (error) {
    console.error(`Не удалось запустить сервер: ${error.message}`);
    process.exit(1);
  }
  console.log(`Сайт:   http://localhost:${config.port}`);
  console.log(`Панель: http://localhost:${config.port}/admin`);
});
