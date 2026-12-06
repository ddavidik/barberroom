import { useState } from "react";

export const useLazyRef = <T>(create: () => T) => useState(() => ({ current: create() }))[0];
