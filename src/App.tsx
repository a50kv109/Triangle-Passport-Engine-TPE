/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import React, { useEffect, useState } from 'react';
import { LanguageCode } from './i18n/translations.ts';
import { TpeWorkspace } from './components/workspace/TpeWorkspace.tsx';

export default function App() {
  const [lang, setLang] = useState<LanguageCode>('ru');

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return <TpeWorkspace lang={lang} setLang={setLang} />;
}
