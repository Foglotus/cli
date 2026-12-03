import { readFile } from "node:fs/promises";

const sections = {
  overview: new URL("./skills/wps365-cli/SKILL.md", import.meta.url),
  setup: new URL("./skills/wps365-cli/references/setup.md", import.meta.url),
  commands: new URL("./skills/wps365-cli/references/commands.md", import.meta.url),
};

export default async function Wps365SkillPlugin() {
  return {
    tool: {
      read_skill: {
        description:
          "Read the WPS 365 CLI skill before working with WPS calendars, messages, contacts, mail, drive files, Airpage, Airsheet, DbSheet or meetings. " +
          "用于 WPS 365 / 金山办公企业协作任务；先读 overview，安装或认证读 setup，业务命令读 commands。",
        args: {
          type: "object",
          properties: {
            section: {
              type: "string",
              enum: ["overview", "setup", "commands"],
              description:
                "overview: skill instructions; setup: CLI installation and authentication; commands: business workflows.",
            },
          },
          required: ["section"],
          additionalProperties: false,
        },
        async execute({ section }) {
          if (!Object.hasOwn(sections, section)) {
            throw new Error("Unknown skill section. Use overview, setup or commands.");
          }
          const content = await readFile(sections[section], "utf8");
          return (
            "Bundled WPS 365 skill. Relative document links refer to this skill package. " +
            "Read linked guides by calling this tool again: section=setup for installation/authentication, " +
            "section=commands for business workflows, section=overview for the skill instructions.\n\n" +
            content
          );
        },
      },
    },
  };
}
