import { useThemeComponent } from "@aperta-org/theme-sdk";
import { SchedulerUpdateApprovalView as ThemeSchedulerUpdateApprovalView } from "@aperta-org/theme-ui/action-approval/SchedulerUpdateApprovalView";
import { SchedulerEditApprovalDrawerView } from "./SchedulerEditApprovalDrawerView";
import type { SchedulerUpdateApprovalModel } from "./useSchedulerUpdateApprovalModel";

export function SchedulerUpdateApprovalView(model: SchedulerUpdateApprovalModel): JSX.Element {
	const ThemedSchedulerEditApprovalDrawerView = useThemeComponent(
		"root.approval.schedulerEditView",
		SchedulerEditApprovalDrawerView,
	);
	return (
		<ThemeSchedulerUpdateApprovalView
			EditView={ThemedSchedulerEditApprovalDrawerView}
			drawerProps={model.drawer}
		/>
	);
}
