export type EmailTemplateData = {
	individualName?: string;
	reviewerName?: string;
	goalTitle?: string;
	cycleLabel?: string;
	feedbackLink?: string;
	weekNumber?: number;
	appUrl?: string;
	currentStreak?: number;
	/** One-click opt-out link for reviewer emails. When provided, shown in the email footer. */
	optOutLink?: string;
};

export type MilestoneCelebrationData = {
	individualName: string;
	milestone: number;
	goalTitle?: string;
	appUrl?: string;
};

export type CoachInvitationData = {
	coachName: string;
	recipientName?: string;
	message?: string;
	inviteUrl: string;
	practiceName?: string;
	practiceDescription?: string;
};

export type CoachClientAcceptedData = {
	coachName: string;
	clientName: string;
	clientEmail: string;
	appUrl?: string;
};

export type CoachReviewerFeedbackReceivedData = {
	coachName: string;
	individualName: string;
	reviewerName?: string;
	weekNumber?: number;
	appUrl?: string;
};

const escapeHtml = (str: string) =>
	str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const baseUrl =
	process.env.PUBLIC_APP_URL || process.env.VERCEL_URL
		? `https://${process.env.PUBLIC_APP_URL || process.env.VERCEL_URL}`
		: 'https://app.forbetra.com';

/** Pass null to omit the preferences link. Reviewers have no account settings. */
const emailFooter = (settingsUrl?: string | null) => {
	const preferences =
		settingsUrl === null
			? ''
			: `<p style="font-size: 11px; color: #94a3b8; margin: 8px 0 0 0;">
			<a href="${settingsUrl || `${baseUrl}/settings`}" style="color: #94a3b8; text-decoration: underline;">Manage notification preferences</a>
		</p>`;
	return `<div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; text-align: center;">
		<p style="font-size: 12px; color: #94a3b8; margin: 0;">Forbetra &mdash; You. And Improved.</p>
		${preferences}
		<p style="font-size: 10px; color: #94a3b8; margin: 8px 0 0 0;">2358 University Ave., #265, San Diego, CA 92104</p>
	</div>`;
};

const textFooter = (settingsUrl?: string | null) => {
	const preferences =
		settingsUrl === null
			? ''
			: `\nManage notification preferences: ${settingsUrl || `${baseUrl}/settings`}`;
	return `\n---\nForbetra — You. And Improved.${preferences}\n2358 University Ave., #265, San Diego, CA 92104`;
};

/** Reviewer emails: no account settings link, only a one-click way to stop requests. */
const reviewerEmailFooter = (
	optOutLink?: string
) => `<div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; text-align: center;">
		<p style="font-size: 12px; color: #94a3b8; margin: 0;">Forbetra &mdash; You. And Improved.</p>
		${
			optOutLink
				? `<p style="font-size: 11px; color: #94a3b8; margin: 8px 0 0 0;"><a href="${optOutLink}" style="color: #94a3b8; text-decoration: underline;">Stop receiving feedback requests</a></p>`
				: ''
		}
		<p style="font-size: 10px; color: #94a3b8; margin: 8px 0 0 0;">2358 University Ave., #265, San Diego, CA 92104</p>
	</div>`;

const reviewerTextFooter = (optOutLink?: string) =>
	textFooter(null) + (optOutLink ? `\nStop receiving feedback requests: ${optOutLink}` : '');

export const emailTemplates = {
	welcomeIndividual: (data: EmailTemplateData) => {
		const name = escapeHtml(data.individualName || 'there');
		return {
			subject: 'Welcome to Forbetra',
			html: `
			<!DOCTYPE html>
			<html>
			<head>
				<meta charset="utf-8">
				<meta name="viewport" content="width=device-width, initial-scale=1.0">
			</head>
			<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #334155; max-width: 600px; margin: 0 auto; padding: 20px;">
				<div style="display: none; max-height: 0; overflow: hidden; font-size: 1px; line-height: 1px; color: #ffffff;">Your development journey starts now</div>
				<div style="background: linear-gradient(135deg, #3b82f6 0%, #6366f1 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
					<h1 style="color: white; margin: 0; font-size: 28px; font-weight: 600;">Welcome to Forbetra</h1>
				</div>
				<div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
					<p style="font-size: 16px; margin-top: 0;">Hi ${name},</p>
					<p style="font-size: 16px;">You're all set! Your development journey starts now.</p>
					<p style="font-size: 16px;">Forbetra helps you turn development goals into measurable behaviors through structured check-ins and reviewer feedback.</p>
					<div style="background: #f1f5f9; padding: 20px; border-radius: 8px; margin: 24px 0;">
						<p style="margin: 0; font-size: 14px; color: #64748b;"><strong>What's next?</strong></p>
						<ul style="margin: 12px 0 0 0; padding-left: 20px; font-size: 14px; color: #64748b;">
							<li>Complete your onboarding to set up your first goal</li>
							<li>Add reviewers who can provide feedback</li>
							<li>Start your weekly check-in journey</li>
						</ul>
					</div>
					<div style="text-align: center; margin: 30px 0;">
						<a href="${data.appUrl || baseUrl}" style="display: inline-block; background: #3b82f6; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">Get Started</a>
					</div>
					<p style="font-size: 14px; color: #64748b; margin-top: 30px;">Questions? Just reply to this email.</p>
				</div>
			${emailFooter()}
			</body>
			</html>
		`,
			text: `Welcome to Forbetra!\n\nHi ${data.individualName || 'there'},\n\nYou're all set! Your development journey starts now.\n\nForbetra helps you turn development goals into measurable behaviors through structured check-ins and reviewer feedback.\n\nWhat's next?\n- Complete your onboarding to set up your first goal\n- Add reviewers who can provide feedback\n- Start your weekly check-in journey\n\nGet started: ${data.appUrl || baseUrl}\n\nQuestions? Just reply to this email.${textFooter()}`
		};
	},

	welcomeReviewer: (data: EmailTemplateData) => {
		const indName = escapeHtml(data.individualName || 'Someone');
		const shName = escapeHtml(data.reviewerName || 'there');
		return {
			subject: `You've been invited to support ${data.individualName || 'someone'}'s growth journey`,
			html: `
			<!DOCTYPE html>
			<html>
			<head>
				<meta charset="utf-8">
				<meta name="viewport" content="width=device-width, initial-scale=1.0">
			</head>
			<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #334155; max-width: 600px; margin: 0 auto; padding: 20px;">
				<div style="display: none; max-height: 0; overflow: hidden; font-size: 1px; line-height: 1px; color: #ffffff;">Help track development with quick feedback</div>
				<div style="background: linear-gradient(135deg, #3b82f6 0%, #6366f1 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
					<h1 style="color: white; margin: 0; font-size: 28px; font-weight: 600;">You're Invited</h1>
				</div>
				<div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
					<p style="font-size: 16px; margin-top: 0;">Hi ${shName},</p>
					<p style="font-size: 16px;"><strong>${indName}</strong> has invited you to be a feedback provider in their development journey.</p>
					<p style="font-size: 16px;">Your role is simple: when they ask for feedback, you'll receive a quick link. It takes less than 60 seconds.</p>
					<div style="background: #f1f5f9; padding: 20px; border-radius: 8px; margin: 24px 0;">
						<p style="margin: 0; font-size: 14px; color: #64748b;"><strong>What to expect:</strong></p>
						<ul style="margin: 12px 0 0 0; padding-left: 20px; font-size: 14px; color: #64748b;">
							<li>Brief feedback requests (2 quick questions)</li>
							<li>No account creation required</li>
							<li>Your feedback helps them track real progress</li>
						</ul>
					</div>
					<p style="font-size: 16px;">You'll receive a feedback request when ${indName} sends one. Checking in does not send it automatically. If a request is still open, you may also get a reminder with a fresh link.</p>
					<p style="font-size: 14px; color: #64748b; margin-top: 30px;">Thank you for supporting their growth!</p>
				</div>
			${reviewerEmailFooter(data.optOutLink)}
			</body>
			</html>
		`,
			text: `You've been invited to support ${data.individualName || 'someone'}'s growth journey\n\nHi ${data.reviewerName || 'there'},\n\n${data.individualName || 'Someone'} has invited you to be a feedback provider in their development journey.\n\nYour role is simple: when they ask for feedback, you'll receive a quick link. It takes less than 60 seconds.\n\nWhat to expect:\n- Brief feedback requests (2 quick questions)\n- No account creation required\n- Your feedback helps them track real progress\n\nYou'll receive a feedback request when they ask for one. Checking in does not send it automatically. If a request is still open after a couple of days, you may get one reminder.\n\nThank you for supporting their growth!${reviewerTextFooter(data.optOutLink)}`
		};
	},

	feedbackInvite: (data: EmailTemplateData) => {
		const indName = escapeHtml(data.individualName || 'Your participant');
		const shName = escapeHtml(data.reviewerName || 'there');
		const objTitle = data.goalTitle ? escapeHtml(data.goalTitle) : '';
		return {
			subject: `60-Second Feedback: How's ${data.individualName || 'Your Participant'} Doing?`,
			html: `
			<!DOCTYPE html>
			<html>
			<head>
				<meta charset="utf-8">
				<meta name="viewport" content="width=device-width, initial-scale=1.0">
			</head>
			<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #334155; max-width: 600px; margin: 0 auto; padding: 20px;">
				<div style="display: none; max-height: 0; overflow: hidden; font-size: 1px; line-height: 1px; color: #ffffff;">Takes less than 60 seconds</div>
				<div style="background: linear-gradient(135deg, #3b82f6 0%, #6366f1 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
					<h1 style="color: white; margin: 0; font-size: 24px; font-weight: 600;">Quick Feedback Request</h1>
				</div>
				<div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
					<p style="font-size: 16px; margin-top: 0;">Hi ${shName},</p>
					<p style="font-size: 16px;"><strong>${indName}</strong> asked for your feedback.</p>
					${objTitle ? `<p style="font-size: 14px; color: #64748b; background: #f1f5f9; padding: 12px; border-radius: 6px; margin: 20px 0;"><strong>Goal:</strong> ${objTitle}</p>` : ''}
					<p style="font-size: 16px;">This will take less than 60 seconds — just two quick questions about effort and progress.</p>
					<p style="font-size: 13px; color: #64748b; margin-top: 16px;">Forbetra is a secure coaching platform. Your feedback is shared only with ${indName} and their coach — never sold or used for any other purpose.</p>
					<div style="text-align: center; margin: 30px 0;">
						<a href="${data.feedbackLink}" style="display: inline-block; background: #3b82f6; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">Share Feedback</a>
					</div>
					<p style="font-size: 12px; color: #94a3b8; text-align: center; margin-top: 20px;">This link expires in 10 days</p>
				</div>
			${reviewerEmailFooter(data.optOutLink)}
			</body>
			</html>
		`,
			text: `60-Second Feedback: How's ${data.individualName || 'Your Participant'} Doing?\n\nHi ${data.reviewerName || 'there'},\n\n${data.individualName || 'Your participant'} asked for your feedback.\n\n${data.goalTitle ? `Goal: ${data.goalTitle}\n\n` : ''}This will take less than 60 seconds — just two quick questions about effort and progress.\n\nForbetra is a secure coaching platform. Your feedback is shared only with ${data.individualName || 'them'} and their coach — never sold or used for any other purpose.\n\nShare feedback: ${data.feedbackLink}\n\nThis link expires in 10 days${reviewerTextFooter(data.optOutLink)}`
		};
	},

	reviewerFeedbackReceived: (data: EmailTemplateData) => {
		const indName = escapeHtml(data.individualName || 'there');
		const shName = escapeHtml(data.reviewerName || 'A reviewer');
		return {
			subject: `${data.reviewerName || 'A reviewer'} shared feedback on your progress`,
			html: `
			<!DOCTYPE html>
			<html>
			<head>
				<meta charset="utf-8">
				<meta name="viewport" content="width=device-width, initial-scale=1.0">
			</head>
			<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #334155; max-width: 600px; margin: 0 auto; padding: 20px;">
				<div style="display: none; max-height: 0; overflow: hidden; font-size: 1px; line-height: 1px; color: #ffffff;">See how your self-assessment aligns</div>
				<div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
					<h1 style="color: white; margin: 0; font-size: 24px; font-weight: 600;">New Feedback Received</h1>
				</div>
				<div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
					<p style="font-size: 16px; margin-top: 0;">Hi ${indName},</p>
					<p style="font-size: 16px;"><strong>${shName}</strong> just shared feedback on your progress.</p>
					<p style="font-size: 16px;">View your updated insights and see how your self-assessment aligns with their perspective.</p>
					<div style="text-align: center; margin: 30px 0;">
						<a href="${data.appUrl || baseUrl}/individual/insights" style="display: inline-block; background: #10b981; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">View Insights</a>
					</div>
					<p style="font-size: 14px; color: #64748b; margin-top: 30px;">Keep up the great work!</p>
				</div>
			${emailFooter()}
			</body>
			</html>
		`,
			text: `${data.reviewerName || 'A reviewer'} shared feedback on your progress\n\nHi ${data.individualName || 'there'},\n\n${data.reviewerName || 'A reviewer'} just shared feedback on your progress.\n\nView your updated insights and see how your self-assessment aligns with their perspective.\n\nView insights: ${data.appUrl || baseUrl}/individual/insights\n\nKeep up the great work!${textFooter()}`
		};
	},

	reminderBase: (data: EmailTemplateData) => {
		const name = escapeHtml(data.individualName || 'there');
		const objTitle = data.goalTitle ? escapeHtml(data.goalTitle) : '';
		const weekLabel = data.weekNumber ? ` (Week ${data.weekNumber})` : '';
		const checkInUrl = `${data.appUrl || baseUrl}/individual/checkin`;
		return {
			subject: `Reminder: Time for your weekly check-in${weekLabel}`,
			html: `
				<!DOCTYPE html>
				<html>
				<head>
					<meta charset="utf-8">
					<meta name="viewport" content="width=device-width, initial-scale=1.0">
				</head>
				<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #334155; max-width: 600px; margin: 0 auto; padding: 20px;">
					<div style="display: none; max-height: 0; overflow: hidden; font-size: 1px; line-height: 1px; color: #ffffff;">A quick check-in on your progress</div>
					<div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
						<h1 style="color: white; margin: 0; font-size: 24px; font-weight: 600;">Time for Your Check-in</h1>
					</div>
					<div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
						<p style="font-size: 16px; margin-top: 0;">Hi ${name},</p>
						<p style="font-size: 16px;">It's time for your weekly check-in${weekLabel}!</p>
						${objTitle ? `<p style="font-size: 14px; color: #64748b; background: #f1f5f9; padding: 12px; border-radius: 6px; margin: 20px 0;"><strong>Goal:</strong> ${objTitle}</p>` : ''}
						${data.currentStreak && data.currentStreak >= 3 ? `<p style="font-size: 16px; color: #c2410c; font-weight: 600;">You're on a ${data.currentStreak} check-in streak — keep it going!</p>` : ''}
						<p style="font-size: 16px;">Take a moment to check in on your effort and progress this week.</p>
						<div style="text-align: center; margin: 30px 0;">
							<a href="${checkInUrl}" style="display: inline-block; background: #f59e0b; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">Complete Check-in</a>
						</div>
						<p style="font-size: 14px; color: #64748b; margin-top: 30px;">Staying consistent helps you track your growth.</p>
					</div>
				${emailFooter()}
				</body>
				</html>
			`,
			text: `Reminder: Time for your weekly check-in${weekLabel}\n\nHi ${data.individualName || 'there'},\n\nIt's time for your weekly check-in${weekLabel}!\n\n${data.currentStreak && data.currentStreak >= 3 ? `You're on a ${data.currentStreak} check-in streak — keep it going!\n\n` : ''}${data.goalTitle ? `Goal: ${data.goalTitle}\n\n` : ''}Take a moment to check in on your effort and progress this week.\n\nComplete check-in: ${checkInUrl}\n\nThis helps you stay consistent and track your growth.${textFooter()}`
		};
	},

	reminderOverdue: (data: EmailTemplateData) => {
		const name = escapeHtml(data.individualName || 'there');
		const objTitle = data.goalTitle ? escapeHtml(data.goalTitle) : '';
		return {
			subject: `Reminder: You have overdue check-ins`,
			html: `
			<!DOCTYPE html>
			<html>
			<head>
				<meta charset="utf-8">
				<meta name="viewport" content="width=device-width, initial-scale=1.0">
			</head>
			<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #334155; max-width: 600px; margin: 0 auto; padding: 20px;">
				<div style="display: none; max-height: 0; overflow: hidden; font-size: 1px; line-height: 1px; color: #ffffff;">You have check-ins waiting</div>
				<div style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
					<h1 style="color: white; margin: 0; font-size: 24px; font-weight: 600;">Overdue Check-ins</h1>
				</div>
				<div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
					<p style="font-size: 16px; margin-top: 0;">Hi ${name},</p>
					${data.currentStreak && data.currentStreak >= 3 ? `<p style="font-size: 16px; color: #c2410c; font-weight: 600;">You have a ${data.currentStreak} streak on the line — don't break it!</p>` : ''}
					<p style="font-size: 16px;">You have some overdue check-ins that need your attention.</p>
					${objTitle ? `<p style="font-size: 14px; color: #64748b; background: #f1f5f9; padding: 12px; border-radius: 6px; margin: 20px 0;"><strong>Goal:</strong> ${objTitle}</p>` : ''}
					<div style="text-align: center; margin: 30px 0;">
						<a href="${data.appUrl || baseUrl}/individual/checkin" style="display: inline-block; background: #ef4444; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">View Dashboard</a>
					</div>
					<p style="font-size: 14px; color: #64748b; margin-top: 30px;">Catching up helps maintain your progress tracking.</p>
				</div>
			${emailFooter()}
			</body>
			</html>
		`,
			text: `Reminder: You have overdue check-ins\n\nHi ${data.individualName || 'there'},\n\n${data.currentStreak && data.currentStreak >= 3 ? `You have a ${data.currentStreak} streak on the line — don't break it!\n\n` : ''}You have some overdue check-ins that need your attention.\n\n${data.goalTitle ? `Goal: ${data.goalTitle}\n\n` : ''}View dashboard: ${data.appUrl || baseUrl}/individual/checkin\n\nCatching up helps maintain your progress tracking.${textFooter()}`
		};
	},

	cycleCompleted: (data: EmailTemplateData) => {
		const name = escapeHtml(data.individualName || 'there');
		const objTitle = data.goalTitle ? escapeHtml(data.goalTitle) : '';
		const journey = data.cycleLabel ? escapeHtml(data.cycleLabel) : '';
		return {
			subject: 'Your journey is complete — your growth report is ready',
			html: `
			<!DOCTYPE html>
			<html>
			<head>
				<meta charset="utf-8">
				<meta name="viewport" content="width=device-width, initial-scale=1.0">
			</head>
			<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #334155; max-width: 600px; margin: 0 auto; padding: 20px;">
				<div style="display: none; max-height: 0; overflow: hidden; font-size: 1px; line-height: 1px; color: #ffffff;">Your growth report is ready</div>
				<div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
					<h1 style="color: white; margin: 0; font-size: 28px; font-weight: 600;">Journey Complete!</h1>
				</div>
				<div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
					<p style="font-size: 16px; margin-top: 0;">Hi ${name},</p>
					<p style="font-size: 16px;">Congratulations — you've completed your journey${journey ? ` <strong>${journey}</strong>` : ''}!</p>
					${objTitle ? `<p style="font-size: 14px; color: #64748b; background: #f1f5f9; padding: 12px; border-radius: 6px; margin: 20px 0;"><strong>Goal:</strong> ${objTitle}</p>` : ''}
					<p style="font-size: 16px;">Your growth report is ready — it summarizes your progress, key patterns, and areas for continued development.</p>
					<div style="text-align: center; margin: 30px 0;">
						<a href="${data.appUrl || baseUrl}/individual/insights" style="display: inline-block; background: #10b981; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">See Your Growth Report</a>
					</div>
					<p style="font-size: 14px; color: #64748b; margin-top: 30px;">When you're ready, start a new journey to keep growing.</p>
				</div>
			${emailFooter()}
			</body>
			</html>
		`,
			text: `Your journey is complete — your growth report is ready\n\nHi ${data.individualName || 'there'},\n\nCongratulations — you've completed your journey${data.cycleLabel ? ` "${data.cycleLabel}"` : ''}!\n\n${data.goalTitle ? `Goal: ${data.goalTitle}\n\n` : ''}Your growth report is ready — it summarizes your progress, key patterns, and areas for continued development.\n\nSee your growth report: ${data.appUrl || baseUrl}/individual/insights\n\nWhen you're ready, start a new journey to keep growing.${textFooter()}`
		};
	},

	reminderReviewerFeedback: (data: EmailTemplateData) => {
		const indName = escapeHtml(data.individualName || 'your participant');
		return {
			subject: `Quick feedback for ${data.individualName || 'your participant'}`,
			html: `
			<!DOCTYPE html>
			<html>
			<head>
				<meta charset="utf-8">
				<meta name="viewport" content="width=device-width, initial-scale=1.0">
			</head>
			<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #334155; max-width: 600px; margin: 0 auto; padding: 20px;">
				<div style="background: white; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
					<p style="font-size: 16px; margin: 0 0 16px 0;">${indName} would value your perspective this week. This link replaces the one sent earlier.</p>
					<div style="text-align: center; margin: 16px 0;">
						<a href="${data.feedbackLink}" style="display: inline-block; background: #3b82f6; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">Rate now &rarr;</a>
					</div>
					<p style="font-size: 12px; color: #94a3b8; text-align: center; margin: 8px 0 0 0;">Takes ~30 seconds</p>
				</div>
			${reviewerEmailFooter(data.optOutLink)}
			</body>
			</html>
		`,
			text: `Quick feedback for ${data.individualName || 'your participant'}\n\n${data.individualName || 'Your participant'} would value your perspective this week. This link replaces the one sent earlier.\n\nRate now: ${data.feedbackLink}\n\nTakes ~30 seconds${reviewerTextFooter(data.optOutLink)}`
		};
	},

	reviewerThankYou: (data: EmailTemplateData) => {
		const indName = escapeHtml(data.individualName || 'your participant');
		const shName = escapeHtml(data.reviewerName || 'there');
		return {
			subject: `Your feedback is now shaping ${data.individualName || 'your participant'}'s insights`,
			html: `
			<!DOCTYPE html>
			<html>
			<head>
				<meta charset="utf-8">
				<meta name="viewport" content="width=device-width, initial-scale=1.0">
			</head>
			<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #334155; max-width: 600px; margin: 0 auto; padding: 20px;">
				<div style="display: none; max-height: 0; overflow: hidden; font-size: 1px; line-height: 1px; color: #ffffff;">Your perspective makes a difference</div>
				<div style="background: linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
					<h1 style="color: white; margin: 0; font-size: 24px; font-weight: 600;">Thank You!</h1>
				</div>
				<div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
					<p style="font-size: 16px; margin-top: 0;">Hi ${shName},</p>
					<p style="font-size: 16px;">Your Week ${data.weekNumber ?? ''} feedback for <strong>${indName}</strong> has been recorded.</p>
					<p style="font-size: 16px;">Your perspective matters — it helps reveal blind spots and validate progress that might otherwise go unnoticed.</p>
					<div style="background: #f5f3ff; padding: 16px; border-radius: 8px; margin: 24px 0; text-align: center;">
						<p style="margin: 0; font-size: 14px; color: #6d28d9;">The gap between self-perception and external feedback is the most powerful growth signal.</p>
					</div>
					<p style="font-size: 14px; color: #64748b;">You'll receive the next feedback request when ${indName} asks for it.</p>
				</div>
			${reviewerEmailFooter(data.optOutLink)}
			</body>
			</html>
		`,
			text: `Your feedback is now shaping ${data.individualName || 'your participant'}'s insights\n\nHi ${data.reviewerName || 'there'},\n\nYour Week ${data.weekNumber ?? ''} feedback for ${data.individualName || 'your participant'} has been recorded.\n\nYour perspective matters — it helps reveal blind spots and validate progress that might otherwise go unnoticed.\n\nYou'll receive the next feedback request when ${data.individualName || 'they'} ask for it.${reviewerTextFooter(data.optOutLink)}`
		};
	},

	reviewerImpactSummary: (data: {
		reviewerName?: string;
		individualName?: string;
		weeksContributed: number;
		totalFeedbacks: number;
		effortTrend: 'up' | 'down' | 'stable';
		performanceTrend: 'up' | 'down' | 'stable';
		optOutLink?: string;
	}) => {
		const trendIcon = (trend: string) => (trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→');
		const trendLabel = (trend: string) =>
			trend === 'up' ? 'trending up' : trend === 'down' ? 'trending down' : 'stable';
		const indName = escapeHtml(data.individualName || 'your participant');
		const shName = escapeHtml(data.reviewerName || 'there');
		return {
			subject: `Your impact on ${data.individualName || 'your participant'}'s growth — monthly summary`,
			html: `
				<!DOCTYPE html>
				<html>
				<head>
					<meta charset="utf-8">
					<meta name="viewport" content="width=device-width, initial-scale=1.0">
				</head>
				<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #334155; max-width: 600px; margin: 0 auto; padding: 20px;">
					<div style="display: none; max-height: 0; overflow: hidden; font-size: 1px; line-height: 1px; color: #ffffff;">See your contribution this month</div>
					<div style="background: linear-gradient(135deg, #0891b2 0%, #06b6d4 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
						<h1 style="color: white; margin: 0; font-size: 24px; font-weight: 600;">Your Impact Summary</h1>
					</div>
					<div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
						<p style="font-size: 16px; margin-top: 0;">Hi ${shName},</p>
						<p style="font-size: 16px;">Here's a snapshot of your contribution to <strong>${indName}'s</strong> development this month.</p>
						<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 24px 0;">
							<tr>
								<td width="50%" style="padding-right: 6px;" valign="top">
									<div style="background: #f0fdfa; padding: 16px; border-radius: 8px; text-align: center;">
										<p style="margin: 0; font-size: 28px; font-weight: 700; color: #0d9488;">${data.weeksContributed}</p>
										<p style="margin: 4px 0 0 0; font-size: 12px; color: #64748b;">Weeks contributed</p>
									</div>
								</td>
								<td width="50%" style="padding-left: 6px;" valign="top">
									<div style="background: #f5f3ff; padding: 16px; border-radius: 8px; text-align: center;">
										<p style="margin: 0; font-size: 28px; font-weight: 700; color: #7c3aed;">${data.totalFeedbacks}</p>
										<p style="margin: 4px 0 0 0; font-size: 12px; color: #64748b;">Total feedbacks</p>
									</div>
								</td>
							</tr>
						</table>
						<div style="background: #f1f5f9; padding: 20px; border-radius: 8px; margin: 24px 0;">
							<p style="margin: 0 0 12px 0; font-size: 14px; font-weight: 600; color: #334155;">Trends (based on your ratings):</p>
							<p style="margin: 0 0 6px 0; font-size: 14px; color: #64748b;">${trendIcon(data.effortTrend)} Effort: ${trendLabel(data.effortTrend)}</p>
							<p style="margin: 0; font-size: 14px; color: #64748b;">${trendIcon(data.performanceTrend)} Performance: ${trendLabel(data.performanceTrend)}</p>
						</div>
						<p style="font-size: 14px; color: #64748b;">Your continued feedback helps ${indName} stay accountable and see the full picture of their growth. Thank you!</p>
						<div style="background: #f0fdfa; padding: 20px; border-radius: 8px; margin: 24px 0; text-align: center;">
							<p style="font-size: 14px; color: #0d9488; font-weight: 600; margin: 0;">Keep the momentum going — when ${indName}'s next feedback request arrives, your response makes a real difference.</p>
						</div>
					</div>
				${reviewerEmailFooter(data.optOutLink)}
				</body>
				</html>
			`,
			text: `Your impact on ${data.individualName || 'your participant'}'s growth — monthly summary\n\nHi ${data.reviewerName || 'there'},\n\nHere's a snapshot of your contribution to ${data.individualName || 'your participant'}'s development this month.\n\nWeeks contributed: ${data.weeksContributed}\nTotal feedbacks: ${data.totalFeedbacks}\n\nTrends (based on your ratings):\n${trendIcon(data.effortTrend)} Effort: ${trendLabel(data.effortTrend)}\n${trendIcon(data.performanceTrend)} Performance: ${trendLabel(data.performanceTrend)}\n\nYour continued feedback helps ${data.individualName || 'them'} stay accountable and see the full picture of their growth. Thank you!${reviewerTextFooter(data.optOutLink)}`
		};
	},

	coachInvitation: (data: CoachInvitationData) => {
		const coach = escapeHtml(data.coachName);
		const recipient = escapeHtml(data.recipientName || 'there');
		const msg = data.message ? escapeHtml(data.message) : '';
		const practiceName = data.practiceName ? escapeHtml(data.practiceName) : '';
		const practiceDescription = data.practiceDescription
			? escapeHtml(data.practiceDescription)
			: '';
		const practiceLine = practiceDescription
			? `<p style="font-size: 16px;">${practiceDescription}</p>`
			: '';
		const practiceText = practiceDescription ? `${data.practiceDescription}\n\n` : '';
		const fromPractice = practiceName ? ` from ${practiceName}` : '';
		return {
			subject: `${data.coachName} invited you to join Forbetra`,
			html: `
			<!DOCTYPE html>
			<html>
			<head>
				<meta charset="utf-8">
				<meta name="viewport" content="width=device-width, initial-scale=1.0">
			</head>
			<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #334155; max-width: 600px; margin: 0 auto; padding: 20px;">
				<div style="display: none; max-height: 0; overflow: hidden; font-size: 1px; line-height: 1px; color: #ffffff;">Join a structured development program</div>
				<div style="background: linear-gradient(135deg, #3b82f6 0%, #6366f1 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
					<h1 style="color: white; margin: 0; font-size: 28px; font-weight: 600;">You're Invited</h1>
				</div>
				<div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
					<p style="font-size: 16px; margin-top: 0;">Hi ${recipient},</p>
					<p style="font-size: 16px;"><strong>${coach}</strong>${fromPractice} has invited you to join Forbetra — a platform for structured personal development.</p>
					${practiceLine}
					${msg ? `<div style="background: #f1f5f9; padding: 16px; border-radius: 8px; margin: 24px 0; border-left: 4px solid #6366f1;"><p style="margin: 0; font-size: 14px; color: #475569; font-style: italic;">"${msg}"</p><p style="margin: 8px 0 0 0; font-size: 13px; color: #64748b;">— ${coach}</p></div>` : ''}
					<div style="background: #f1f5f9; padding: 20px; border-radius: 8px; margin: 24px 0;">
						<p style="margin: 0; font-size: 14px; color: #64748b;"><strong>What to expect:</strong></p>
						<ul style="margin: 12px 0 0 0; padding-left: 20px; font-size: 14px; color: #64748b;">
							<li>Set a development goal and break it into observable behaviors</li>
							<li>Track your effort and performance with weekly check-ins</li>
							<li>Get feedback from reviewers who see your work</li>
							<li>Receive AI-powered insights and coaching from ${coach}</li>
						</ul>
					</div>
					<div style="text-align: center; margin: 30px 0;">
						<a href="${data.inviteUrl}" style="display: inline-block; background: linear-gradient(135deg, #6366f1, #3b82f6); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">Accept Invitation</a>
					</div>
					<p style="font-size: 12px; color: #94a3b8; text-align: center; margin-top: 20px;">This invitation is valid for 30 days</p>
				</div>
			${emailFooter()}
			</body>
			</html>
		`,
			text: `${data.coachName} invited you to join Forbetra\n\nHi ${data.recipientName || 'there'},\n\n${data.coachName}${data.practiceName ? ` from ${data.practiceName}` : ''} has invited you to join Forbetra — a platform for structured personal development.\n\n${practiceText}${data.message ? `"${data.message}"\n— ${data.coachName}\n\n` : ''}What to expect:\n- Set a development goal and break it into observable behaviors\n- Track your effort and performance with weekly check-ins\n- Get feedback from reviewers who see your work\n- Receive AI-powered insights and coaching from ${data.coachName}\n\nAccept invitation: ${data.inviteUrl}\n\nThis invitation is valid for 30 days${textFooter()}`
		};
	},

	coachClientAccepted: (data: CoachClientAcceptedData) => {
		const coach = escapeHtml(data.coachName);
		const client = escapeHtml(data.clientName);
		const clientEmail = escapeHtml(data.clientEmail);
		return {
			subject: `${data.clientName} accepted your Forbetra invitation`,
			html: `
			<!DOCTYPE html>
			<html>
			<head>
				<meta charset="utf-8">
				<meta name="viewport" content="width=device-width, initial-scale=1.0">
			</head>
			<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #334155; max-width: 600px; margin: 0 auto; padding: 20px;">
				<div style="display: none; max-height: 0; overflow: hidden; font-size: 1px; line-height: 1px; color: #ffffff;">A new client has joined your roster</div>
				<div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
					<h1 style="color: white; margin: 0; font-size: 24px; font-weight: 600;">New Client Joined</h1>
				</div>
				<div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
					<p style="font-size: 16px; margin-top: 0;">Hi ${coach},</p>
					<p style="font-size: 16px;"><strong>${client}</strong> (${clientEmail}) has accepted your invitation and joined Forbetra.</p>
					<p style="font-size: 16px;">They'll now appear in your roster. Once they complete onboarding, you'll be able to view their check-ins and generate coaching insights.</p>
					<div style="text-align: center; margin: 30px 0;">
						<a href="${data.appUrl || baseUrl}/coach/roster" style="display: inline-block; background: #10b981; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">View Roster</a>
					</div>
				</div>
			${emailFooter(`${baseUrl}/coach/settings`)}
			</body>
			</html>
		`,
			text: `${data.clientName} accepted your Forbetra invitation\n\nHi ${data.coachName},\n\n${data.clientName} (${data.clientEmail}) has accepted your invitation and joined Forbetra.\n\nThey'll now appear in your roster. Once they complete onboarding, you'll be able to view their check-ins and generate coaching insights.\n\nView roster: ${data.appUrl || baseUrl}/coach/roster${textFooter(`${baseUrl}/coach/settings`)}`
		};
	},

	coachReviewerFeedbackReceived: (data: CoachReviewerFeedbackReceivedData) => {
		const coach = escapeHtml(data.coachName);
		const client = escapeHtml(data.individualName);
		const reviewer = escapeHtml(data.reviewerName || 'A reviewer');
		const week = data.weekNumber ? ` (Week ${data.weekNumber})` : '';
		return {
			subject: `Reviewer feedback received for ${data.individualName}${week}`,
			html: `
			<!DOCTYPE html>
			<html>
			<head>
				<meta charset="utf-8">
				<meta name="viewport" content="width=device-width, initial-scale=1.0">
			</head>
			<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #334155; max-width: 600px; margin: 0 auto; padding: 20px;">
				<div style="display: none; max-height: 0; overflow: hidden; font-size: 1px; line-height: 1px; color: #ffffff;">New reviewer feedback for your client</div>
				<div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
					<h1 style="color: white; margin: 0; font-size: 24px; font-weight: 600;">Reviewer Feedback Received</h1>
				</div>
				<div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
					<p style="font-size: 16px; margin-top: 0;">Hi ${coach},</p>
					<p style="font-size: 16px;"><strong>${reviewer}</strong> just submitted feedback for your client <strong>${client}</strong>${week}.</p>
					<p style="font-size: 16px;">Open your client list to review the latest insights and coaching opportunities.</p>
					<div style="text-align: center; margin: 30px 0;">
						<a href="${data.appUrl || baseUrl}/coach/roster" style="display: inline-block; background: #10b981; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">View clients</a>
					</div>
				</div>
			${emailFooter(`${baseUrl}/coach/settings`)}
			</body>
			</html>
		`,
			text: `Reviewer feedback received for ${data.individualName}${week}\n\nHi ${data.coachName},\n\n${data.reviewerName || 'A reviewer'} just submitted feedback for your client ${data.individualName}${week}.\n\nOpen your client list to review the latest insights and coaching opportunities.\n\nView clients: ${data.appUrl || baseUrl}/coach/roster${textFooter(`${baseUrl}/coach/settings`)}`
		};
	},

	milestoneCelebration: (data: MilestoneCelebrationData) => {
		const name = escapeHtml(data.individualName || 'there');
		const milestoneMessages: Record<number, { emoji: string; headline: string; body: string }> = {
			3: {
				emoji: '🔥',
				headline: 'First Streak!',
				body: "You've checked in 3 times in a row. Consistency is the first step to real growth."
			},
			7: {
				emoji: '⚡',
				headline: 'One Week Strong!',
				body: "7 consecutive check-ins. You're building a habit that compounds over time."
			},
			14: {
				emoji: '🏆',
				headline: 'Two-Week Powerhouse!',
				body: '14 straight check-ins — your commitment to growth is showing up in the data.'
			},
			21: {
				emoji: '🌟',
				headline: 'Three Weeks of Momentum!',
				body: '21 check-ins without missing a beat. Research says habits form around this mark.'
			},
			30: {
				emoji: '💎',
				headline: 'A Full Month!',
				body: '30 consecutive check-ins. Your dedication to self-improvement is exceptional.'
			},
			50: {
				emoji: '👑',
				headline: 'Elite Commitment!',
				body: '50 straight check-ins — you are in rare company. Keep leading by example.'
			}
		};
		const m = milestoneMessages[data.milestone] ?? {
			emoji: '🎉',
			headline: `${data.milestone} Check-in Streak!`,
			body: `You've hit ${data.milestone} consecutive check-ins. Keep the momentum going!`
		};
		const objLine = data.goalTitle
			? `<p style="font-size: 14px; color: #64748b; background: #f1f5f9; padding: 12px; border-radius: 6px; margin: 20px 0;"><strong>Goal:</strong> ${escapeHtml(data.goalTitle)}</p>`
			: '';

		return {
			subject: `${m.emoji} ${m.headline} — ${data.milestone} check-ins in a row!`,
			html: `
				<!DOCTYPE html>
				<html>
				<head>
					<meta charset="utf-8">
					<meta name="viewport" content="width=device-width, initial-scale=1.0">
				</head>
				<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #334155; max-width: 600px; margin: 0 auto; padding: 20px;">
					<div style="display: none; max-height: 0; overflow: hidden; font-size: 1px; line-height: 1px; color: #ffffff;">${m.headline} — ${data.milestone} consecutive check-ins</div>
					<div style="background: linear-gradient(135deg, #f59e0b 0%, #ef4444 100%); padding: 40px 30px; text-align: center; border-radius: 12px 12px 0 0;">
						<p style="font-size: 48px; margin: 0 0 10px 0;">${m.emoji}</p>
						<h1 style="color: white; margin: 0; font-size: 28px; font-weight: 700;">${m.headline}</h1>
						<p style="color: rgba(255,255,255,0.9); margin: 8px 0 0; font-size: 16px;">${data.milestone} consecutive check-ins</p>
					</div>
					<div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
						<p style="font-size: 16px; margin-top: 0;">Hi ${name},</p>
						<p style="font-size: 16px;">${m.body}</p>
						${objLine}
						<div style="text-align: center; margin: 30px 0;">
							<a href="${data.appUrl || baseUrl}/individual/progress" style="display: inline-block; background: #f59e0b; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">View Your Progress</a>
						</div>
					</div>
				${emailFooter()}
				</body>
				</html>
			`,
			text: `${m.emoji} ${m.headline}\n\nHi ${data.individualName},\n\n${m.body}\n\n${data.goalTitle ? `Goal: ${data.goalTitle}\n\n` : ''}View your progress: ${data.appUrl || baseUrl}/individual/progress${textFooter()}`
		};
	},

	reviewerRequestedNewLink: (data: EmailTemplateData) => {
		const indName = escapeHtml(data.individualName || 'there');
		const shName = escapeHtml(data.reviewerName || 'A reviewer');
		const reviewersUrl = `${data.appUrl || baseUrl}/individual/reviewers`;
		return {
			subject: `${data.reviewerName || 'A reviewer'} requested a new feedback link`,
			html: `
			<!DOCTYPE html>
			<html>
			<head>
				<meta charset="utf-8">
				<meta name="viewport" content="width=device-width, initial-scale=1.0">
			</head>
			<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #334155; max-width: 600px; margin: 0 auto; padding: 20px;">
				<div style="background: linear-gradient(135deg, #3b82f6 0%, #6366f1 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
					<h1 style="color: white; margin: 0; font-size: 24px; font-weight: 600;">A reviewer needs a fresh link</h1>
				</div>
				<div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
					<p style="font-size: 16px; margin-top: 0;">Hi ${indName},</p>
					<p style="font-size: 16px;"><strong>${shName}</strong> tried to use a feedback link that had expired or already been used.</p>
					<p style="font-size: 16px;">They're ready to give you feedback — you just need to send them a new link from your reviewer settings.</p>
					<div style="text-align: center; margin: 30px 0;">
						<a href="${reviewersUrl}" style="display: inline-block; background: #3b82f6; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">Manage reviewers</a>
					</div>
				</div>
			${emailFooter()}
			</body>
			</html>
		`,
			text: `A reviewer needs a fresh feedback link\n\nHi ${data.individualName || 'there'},\n\n${data.reviewerName || 'A reviewer'} tried to use a feedback link that had expired or already been used. They're ready to give you feedback — you just need to send them a new link from your reviewer settings.\n\nManage reviewers: ${reviewersUrl}${textFooter()}`
		};
	},

	individualMonthlySummary: (data: {
		individualName?: string;
		goalTitle: string;
		checkInCount: number;
		feedbackCount: number;
		myEffortThis: number | null;
		myPerfThis: number | null;
		reviewerEffortThis: number | null;
		reviewerPerfThis: number | null;
		gapDelta: number | null; // positive = gap widening, negative = closing
	}) => {
		const name = escapeHtml(data.individualName || 'there');
		const obj = escapeHtml(data.goalTitle);
		const progressUrl = `${baseUrl}/individual/progress`;

		const trendLine = (() => {
			if (data.gapDelta === null) return null;
			const abs = Math.abs(data.gapDelta).toFixed(1);
			if (data.gapDelta < -0.3) return `Your perception gap closed by ${abs} this month.`;
			if (data.gapDelta > 0.3)
				return `Your perception gap widened by ${abs} this month — worth a look.`;
			return `Your perception gap held steady this month.`;
		})();

		const statRow = (label: string, value: string | null) =>
			value === null
				? ''
				: `<tr><td style="padding: 4px 12px 4px 0; color: #64748b; font-size: 13px;">${label}</td><td style="padding: 4px 0; color: #0f172a; font-size: 14px; font-weight: 600;">${value}</td></tr>`;

		return {
			subject: `Your Forbetra month — ${data.checkInCount} check-in${data.checkInCount === 1 ? '' : 's'}, ${data.feedbackCount} reviewer response${data.feedbackCount === 1 ? '' : 's'}`,
			html: `
				<!DOCTYPE html>
				<html>
				<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /></head>
				<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #334155; max-width: 600px; margin: 0 auto; padding: 20px;">
					<div style="background: linear-gradient(135deg, #3b82f6 0%, #6366f1 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
						<h1 style="color: white; margin: 0; font-size: 24px; font-weight: 600;">Your month in motion</h1>
						<p style="color: rgba(255,255,255,0.85); margin: 6px 0 0; font-size: 14px;">A snapshot of the last 30 days on Forbetra</p>
					</div>
					<div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
						<p style="font-size: 16px; margin-top: 0;">Hi ${name},</p>
						<p style="font-size: 16px;">Here's what happened this month on <strong>${obj}</strong>.</p>
						<div style="background: #f1f5f9; padding: 18px 20px; border-radius: 8px; margin: 20px 0;">
							<table style="width: 100%; border-collapse: collapse;">
								${statRow('Check-ins completed', String(data.checkInCount))}
								${statRow('Reviewer responses received', String(data.feedbackCount))}
								${statRow('Your effort (avg)', data.myEffortThis !== null ? data.myEffortThis.toFixed(1) : null)}
								${statRow('Your performance (avg)', data.myPerfThis !== null ? data.myPerfThis.toFixed(1) : null)}
								${statRow('Reviewer effort (avg)', data.reviewerEffortThis !== null ? data.reviewerEffortThis.toFixed(1) : null)}
								${statRow('Reviewer performance (avg)', data.reviewerPerfThis !== null ? data.reviewerPerfThis.toFixed(1) : null)}
							</table>
						</div>
						${trendLine ? `<p style="font-size: 15px; color: #334155; margin: 16px 0;">${escapeHtml(trendLine)}</p>` : ''}
						<div style="text-align: center; margin: 28px 0;">
							<a href="${progressUrl}" style="display: inline-block; background: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px;">See your progress</a>
						</div>
						<p style="font-size: 13px; color: #64748b;">Keep showing up. The compounding is real.</p>
					</div>
				${emailFooter()}
				</body>
				</html>
			`,
			text: `Your Forbetra month\n\nHi ${data.individualName || 'there'},\n\nHere's what happened this month on ${data.goalTitle}.\n\n• Check-ins completed: ${data.checkInCount}\n• Reviewer responses: ${data.feedbackCount}\n${data.myEffortThis !== null ? `• Your effort (avg): ${data.myEffortThis.toFixed(1)}\n` : ''}${data.myPerfThis !== null ? `• Your performance (avg): ${data.myPerfThis.toFixed(1)}\n` : ''}${data.reviewerEffortThis !== null ? `• Reviewer effort (avg): ${data.reviewerEffortThis.toFixed(1)}\n` : ''}${data.reviewerPerfThis !== null ? `• Reviewer performance (avg): ${data.reviewerPerfThis.toFixed(1)}\n` : ''}${trendLine ? `\n${trendLine}\n` : ''}\nSee your progress: ${progressUrl}\n\nKeep showing up. The compounding is real.${textFooter()}`
		};
	},

	scorecardShiftAlert: (data: {
		individualName?: string;
		goalTitle: string;
		dimension: 'effort' | 'performance';
		direction: 'widening' | 'closing';
		gapNow: number;
		gapBefore: number;
		deltaAbs: number;
	}) => {
		const name = escapeHtml(data.individualName || 'there');
		const obj = escapeHtml(data.goalTitle);
		const scorecardUrl = `${baseUrl}/individual/scorecard`;
		const dim = data.dimension;
		const dir = data.direction;
		const sign = (n: number) => (n > 0 ? '+' : '') + n.toFixed(1);
		const narrative =
			dir === 'widening'
				? `Your ${dim} gap widened from ${sign(data.gapBefore)} to ${sign(data.gapNow)} this week — your view of yourself and your reviewers' view are drifting apart.`
				: `Your ${dim} gap closed from ${sign(data.gapBefore)} to ${sign(data.gapNow)} this week — you and your reviewers are converging on what's happening.`;
		const sub =
			dir === 'widening'
				? `Your scorecard gap on ${dim} just widened ${data.deltaAbs.toFixed(1)} points`
				: `Your scorecard gap on ${dim} just closed ${data.deltaAbs.toFixed(1)} points`;
		return {
			subject: sub,
			html: `
				<!DOCTYPE html>
				<html>
				<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /></head>
				<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #334155; max-width: 600px; margin: 0 auto; padding: 20px;">
					<div style="background: linear-gradient(135deg, #3b82f6 0%, #6366f1 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
						<h1 style="color: white; margin: 0; font-size: 22px; font-weight: 600;">Your scorecard shifted this week</h1>
					</div>
					<div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
						<p style="font-size: 16px; margin-top: 0;">Hi ${name},</p>
						<p style="font-size: 16px;">Something interesting happened in <strong>${obj}</strong> this week.</p>
						<p style="font-size: 16px;">${escapeHtml(narrative)}</p>
						<div style="text-align: center; margin: 28px 0;">
							<a href="${scorecardUrl}" style="display: inline-block; background: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px;">See what changed</a>
						</div>
						<p style="font-size: 13px; color: #64748b;">Positive gap (your score &gt; reviewers') usually means you see yourself more favorably than they do. Negative means the reverse.</p>
					</div>
				${emailFooter()}
				</body>
				</html>
			`,
			text: `${sub}\n\nHi ${data.individualName || 'there'},\n\nSomething interesting happened in ${data.goalTitle} this week.\n\n${narrative}\n\nSee what changed: ${scorecardUrl}\n\nPositive gap (your score > reviewers') usually means you see yourself more favorably than they do. Negative means the reverse.${textFooter()}`
		};
	}
};
