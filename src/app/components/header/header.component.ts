import { Component, computed, inject } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { MatIconButton } from '@angular/material/button';
import { ChatService } from '../../services/chat.service';
import { DialogService } from '../../services/dialog.service';

@Component({
    selector: 'app-header',
    standalone: true,
    imports: [MatIcon, MatIconButton],
    templateUrl: './header.component.html',
    styleUrl: './header.component.css',
})
export class HeaderComponent {
    private chatService = inject(ChatService);
    private dialogService = inject(DialogService);

    headerName = computed(() => this.chatService.getHeaderName());

    onToggleChat() {
        this.chatService.toggleChat();

        if (this.dialogService.shouldShowSessionFeedbackDialog()) {
            const dialogRef = this.dialogService.openSessionFeedbackDialog();

            dialogRef.afterClosed().subscribe((dialogResult: SessionFeedbackDialogResult | undefined | void) => {
                if (dialogResult) {
                    const sessionId = this.chatService.getSessionId();
                    this.chatService.postSessionRating(sessionId, dialogResult.rating);

                    if (dialogResult.feedback) {
                        this.chatService.postSessionFeedback(sessionId, dialogResult.feedback);
                    }
                }
                this.dialogService.sessionFeedbackDialogCompleted();
            });
        }
    }
}
