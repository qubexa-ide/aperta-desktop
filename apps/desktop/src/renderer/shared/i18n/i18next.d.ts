// react-i18next 类型增强：基于 en 资源给 t() / useTranslation 提供 key 自动补全与校验。
import "i18next";
import type abilities from "@/shared/i18n/locales/en/abilities.json";
import type automation from "@/shared/i18n/locales/en/automation.json";
import type batchTasks from "@/shared/i18n/locales/en/batch-tasks.json";
import type chat from "@/shared/i18n/locales/en/chat.json";
import type common from "@/shared/i18n/locales/en/common.json";
import type main from "@/shared/i18n/locales/en/main.json";
import type message from "@/shared/i18n/locales/en/message.json";
import type pet from "@/shared/i18n/locales/en/pet.json";
import type project from "@/shared/i18n/locales/en/project.json";
import type settings from "@/shared/i18n/locales/en/settings.json";
import type skills from "@/shared/i18n/locales/en/skills.json";
import type swarm from "@/shared/i18n/locales/en/swarm.json";

declare module "i18next" {
	interface CustomTypeOptions {
		defaultNS: "common";
		resources: {
			common: typeof common;
			main: typeof main;
			message: typeof message;
			chat: typeof chat;
			project: typeof project;
			pet: typeof pet;
			settings: typeof settings;
			skills: typeof skills;
			abilities: typeof abilities;
			"batch-tasks": typeof batchTasks;
			automation: typeof automation;
			swarm: typeof swarm;
		};
	}
}
