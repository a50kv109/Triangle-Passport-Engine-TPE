# Embedding Guide for TPE & TGP

## 1. Installation & Import
Import TPE directly into your TypeScript/JavaScript project:
```typescript
import { createTrianglePassport, verifyTgpPassport } from 'triangle-passport-engine';
```

## 2. Basic Usage
```typescript
const result = createTrianglePassport({ mode: 'SIDES', a: 3, b: 4, c: 5 });
if (result.success && result.passport) {
  console.log('Passport ID:', result.passport.identification.tgpId);
}
```
