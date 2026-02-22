import { SecurityFlag } from "./types";

export function scanCodeForSecurity(code: string): SecurityFlag[] {
  const flags: SecurityFlag[] = [];

  // Check for dangerouslySetInnerHTML
  if (code.includes("dangerouslySetInnerHTML")) {
    flags.push({
      level: "red",
      message: "This code injects raw HTML. Make sure the content is safe.",
    });
  }

  // Check for hardcoded secrets
  const secretPatterns = [
    /sk-[a-zA-Z0-9]{20,}/,
    /(?:api[_-]?key|apikey)\s*[=:]\s*["'][^"']{8,}["']/i,
    /(?:password|passwd|pwd)\s*[=:]\s*["'][^"']+["']/i,
    /(?:secret|token)\s*[=:]\s*["'][^"']{8,}["']/i,
    /(?:database_url|db_url|connection_string)\s*[=:]\s*["'][^"']+["']/i,
  ];

  for (const pattern of secretPatterns) {
    if (pattern.test(code)) {
      flags.push({
        level: "red",
        message: "This might contain a hardcoded secret. Never put keys in your code.",
      });
      break;
    }
  }

  // Check for sensitive data in browser storage
  const storagePattern = /(?:localStorage|sessionStorage)\s*\.\s*setItem\s*\(\s*["'][^"']*(?:token|key|password|secret|credential|auth)[^"']*["']/i;
  if (storagePattern.test(code)) {
    flags.push({
      level: "yellow",
      message: "Sensitive data is being stored in the browser. This could be a security risk.",
    });
  }

  // Check for API routes without auth checks
  const isApiRoute = /(?:export\s+(?:async\s+)?function\s+(?:GET|POST|PUT|DELETE|PATCH))|(?:app\.(?:get|post|put|delete|patch)\s*\()/i.test(code);
  if (isApiRoute) {
    const hasAuthCheck = /(?:getAuth|currentUser|session|auth\(\)|getSession|getServerSession|getToken|verifyToken|authenticate|isAuthenticated|requireAuth)/i.test(code);
    if (!hasAuthCheck) {
      flags.push({
        level: "red",
        message: "This API route might not check if the user is logged in.",
      });
    }
  }

  // Check for console.log with sensitive variable names
  const sensitiveLogPattern = /console\s*\.\s*log\s*\([^)]*(?:password|secret|token|key|credential|auth|session)[^)]*\)/i;
  if (sensitiveLogPattern.test(code)) {
    flags.push({
      level: "yellow",
      message: "Sensitive data might be logged to the console.",
    });
  }

  return flags;
}
