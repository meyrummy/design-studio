// Ошибка с HTTP-статусом; field указывает на неверно заполненное поле
export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export function validationError(fields) {
  return new HttpError(400, Object.values(fields).join('. '), fields);
}
