import { z } from "zod";
import { JiraClient } from "../jira-client.js";

export const definition = {
  name: "update_issue",
  description:
    "Update fields on an existing JIRA issue. Can update summary, description, priority, assignee, and labels.",
  inputSchema: {
    type: "object" as const,
    properties: {
      issue_key: {
        type: "string",
        description: "JIRA issue key (e.g. 'PROJ-123')",
      },
      summary: {
        type: "string",
        description: "New summary/title for the issue (optional)",
      },
      description: {
        type: "string",
        description: "New description for the issue (optional)",
      },
      priority: {
        type: "string",
        description: "Priority name (e.g. 'High', 'Medium', 'Low') (optional)",
      },
      assignee: {
        type: "string",
        description: "Assignee account ID or username (optional, use null to unassign)",
      },
      labels: {
        type: "array",
        items: { type: "string" },
        description: "Array of labels to set on the issue (optional, replaces existing labels)",
      },
    },
    required: ["issue_key"],
  },
};

const Schema = z.object({
  issue_key: z.string().min(1, "Issue key is required"),
  summary: z.string().optional(),
  description: z.string().optional(),
  priority: z.string().optional(),
  assignee: z.string().nullable().optional(),
  labels: z.array(z.string()).optional(),
});

export async function handler(
  args: Record<string, unknown>,
  client: JiraClient
): Promise<string> {
  const { issue_key, summary, description, priority, assignee, labels } = Schema.parse(args);

  const fields: Record<string, unknown> = {};

  if (summary !== undefined) {
    fields.summary = summary;
  }
  if (description !== undefined) {
    fields.description = description;
  }
  if (priority !== undefined) {
    fields.priority = { name: priority };
  }
  if (assignee !== undefined) {
    fields.assignee = assignee === null ? null : { name: assignee };
  }
  if (labels !== undefined) {
    fields.labels = labels;
  }

  if (Object.keys(fields).length === 0) {
    return JSON.stringify(
      {
        success: false,
        issue_key,
        message: "No fields provided to update. Provide at least one of: summary, description, priority, assignee, labels",
      },
      null,
      2
    );
  }

  await client.updateIssue(issue_key, { fields });

  return JSON.stringify(
    {
      success: true,
      issue_key,
      updated_fields: Object.keys(fields),
      url: `${client.jiraUrl}/browse/${issue_key}`,
      message: `${issue_key} updated successfully`,
    },
    null,
    2
  );
}
