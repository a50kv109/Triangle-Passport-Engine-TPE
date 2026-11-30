/**
 * @license
 * SPDX-License-Identifier: MIT
 */

export type TgpErrorCode =
  | 'TGP_VALIDATION_ERROR'
  | 'TGP_VERSION_ERROR'
  | 'TGP_SERIALIZATION_ERROR'
  | 'TGP_INVARIANT_ERROR'
  | 'TGP_ADAPTER_ERROR';

export class TgpError extends Error {
  public readonly code: TgpErrorCode;
  public readonly details?: readonly string[];

  constructor(code: TgpErrorCode, message: string, details?: readonly string[]) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.details = details ? Object.freeze([...details]) : undefined;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class TgpValidationError extends TgpError {
  constructor(message: string, details?: readonly string[]) {
    super('TGP_VALIDATION_ERROR', message, details);
  }
}

export class TgpVersionError extends TgpError {
  constructor(message: string, details?: readonly string[]) {
    super('TGP_VERSION_ERROR', message, details);
  }
}

export class TgpSerializationError extends TgpError {
  constructor(message: string, details?: readonly string[]) {
    super('TGP_SERIALIZATION_ERROR', message, details);
  }
}

export class TgpInvariantError extends TgpError {
  constructor(message: string, details?: readonly string[]) {
    super('TGP_INVARIANT_ERROR', message, details);
  }
}

export class TgpAdapterError extends TgpError {
  constructor(message: string, details?: readonly string[]) {
    super('TGP_ADAPTER_ERROR', message, details);
  }
}
