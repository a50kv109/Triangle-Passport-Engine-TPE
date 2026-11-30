/**
 * @license
 * SPDX-License-Identifier: MIT
 */

export class TpeError extends Error {
  constructor(message: string, public readonly code: string = 'TPE_ERROR') {
    super(message);
    this.name = 'TpeError';
  }
}

export class TpeValidationError extends TpeError {
  constructor(message: string) {
    super(message, 'TPE_VALIDATION_ERROR');
    this.name = 'TpeValidationError';
  }
}

export class TpeGeometricError extends TpeError {
  constructor(message: string) {
    super(message, 'TPE_GEOMETRIC_ERROR');
    this.name = 'TpeGeometricError';
  }
}
