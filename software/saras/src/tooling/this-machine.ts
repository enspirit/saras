/** Whether a host is this machine itself: what is said there is heard by nobody else. */
export const isThisMachine = (host: string): boolean => /^(localhost|127\.\d+\.\d+\.\d+|::1|\[::1\])$/i.test(host);
