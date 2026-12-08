// Old address of the call test page. It now points to /internal-call-paul.
// Temporary: delete with the other test pages.
import React, { useEffect } from 'react';

export default function InternalCallsMoved() {
  useEffect(() => { window.location.replace('/internal-call-paul'); }, []);
  return null;
}
