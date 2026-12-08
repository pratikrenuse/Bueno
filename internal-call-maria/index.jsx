// Temporary test page: Maria calls the number entered. No meta.js, so no homepage card.
import React from 'react';
import CallTester from '../CallTester.jsx';

export default function InternalCallMaria() {
  return <CallTester agent="maria" name="Maria" he="she" />;
}
