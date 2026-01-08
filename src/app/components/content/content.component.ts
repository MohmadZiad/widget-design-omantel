import { AfterViewInit, Component, computed, ElementRef, inject } from '@angular/core';
import { ChatService } from '../../services/chat.service';
import { MessageComponent } from '../message/message.component';

@Component({
    selector: 'app-content',
    standalone: true,
    imports: [MessageComponent],
    templateUrl: './content.component.html',
    styleUrl: './content.component.css',
})
export class ContentComponent implements AfterViewInit {
    private chatService = inject(ChatService);
    chatMessages = computed(() => this.chatService.getChatMessages());
    chatContainer = inject(ElementRef);

    ngAfterViewInit(): void {
        this.chatService.setContainerRef(this.chatContainer);
        this.chatService.scrollToBottom();
    }
}
