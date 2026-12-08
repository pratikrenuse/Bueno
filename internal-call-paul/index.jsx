// Temporary test page: Paul (Felix voice clone) calls the number entered. No meta.js, so no homepage card.
import React from 'react';
import CallTester from '../CallTester.jsx';

export default function InternalCallPaul() {
  return <CallTester agent="paul" name="Paul" he="he" />;
}
