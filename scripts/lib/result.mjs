// Checks a value against the small part of JSON Schema that agents/result.schema.json uses.
export function schemaErrors(schema, value, path = "result") {
  const type = Array.isArray(value)
    ? "array"
    : value === null
      ? "null"
      : Number.isInteger(value)
        ? "integer"
        : typeof value;
  if (type !== schema.type)
    return [`${path} should be ${schema.type}, not ${type}`];
  if (schema.enum && !schema.enum.includes(value))
    return [`${path} has the unknown value "${value}"`];
  if (type === "array")
    return value.flatMap((item, i) =>
      schemaErrors(schema.items, item, `${path}[${i}]`),
    );
  if (type !== "object") return [];
  const known = schema.properties;
  return [
    ...schema.required
      .filter((key) => !Object.hasOwn(value, key))
      .map((key) => `${path}.${key} is missing`),
    ...Object.keys(value).flatMap((key) =>
      Object.hasOwn(known, key)
        ? schemaErrors(known[key], value[key], `${path}.${key}`)
        : [`${path}.${key} is not allowed`],
    ),
  ];
}

// A verdict has to agree with the rest of the result and with the rules of its role.
export function contradictions(
  role,
  { verdict, findings, scores, not_checked },
) {
  const serious = findings.filter((f) => f.severity !== "minor").length;
  if (verdict === "fail" && !findings.length)
    return ["the verdict is fail, but there are no findings"];
  if (verdict !== "pass") return [];
  if (serious)
    return [
      `the verdict is pass, but ${serious} finding(s) are blocker or major`,
    ];
  if (role === "mock-grader" && !scores.length)
    return ["the verdict is pass, but there are no scores"];
  if (role === "auditor" && not_checked.length)
    return ["the verdict is pass, but some facts were not checked"];
  return [];
}
