import { BadRequestException, ValidationPipe } from '@nestjs/common';

export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: (errors) => {
      const messages = errors.flatMap((error) => Object.values(error.constraints ?? {}));

      return new BadRequestException(messages.join('; ') || 'Invalid input data');
    },
  });
}
