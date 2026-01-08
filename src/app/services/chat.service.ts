import { ElementRef, inject, Injectable, signal } from '@angular/core';
import { SendMessageRequestDTO } from '../dto/send-message-request.dto';
import { ChatMessage, ChatMessages, IUnsubscribable } from '../models/chat.model';
import { generateUUID } from '../utils/uuid.util';
import { ApiService } from './api.service';
import { interval, Subscription } from 'rxjs';
import { mergeMap } from 'rxjs/operators';
import { PollMessagesResponseDTO, PollMessagesResponseMessage } from '../dto/poll-messages-response.dto';
import { SenderType } from '../enums/sender-type.enum';
import { MessageStatusType } from '../enums/message-status-type.enum';
import { environment } from '../../environments/environment';
import { MessageRatingType } from '../enums/message-rating-type.enum';
import { CHAT_POLLING_INTERVAL_MS, CHAT_SCROLL_DELAY_MS } from '../constants/chat.constants';
import { postMessageFeedbackRequestDTO } from '../dto/post-message-feedback-request.dto';

@Injectable({
    providedIn: 'root',
}) // TODO: split chat service logic on different classes like messageService, sessionService and so on.
// This class should contain main properties like headerName, isOpen etc., and invoke api methods
export class ChatService implements IUnsubscribable {
    userInput = signal<string>('');
    private isOpen = signal<boolean>(false);
    private chatMessages = signal<ChatMessages>([]);
    private headerName = signal<string>('F2 Chatbot');
    private chatContainer = signal<ElementRef | null>(null);
    private sessionId = signal<string>('');

    private pollingSubscription: Subscription | null = null;

    private readonly api = inject(ApiService);

    getIsOpen(): boolean {
        return this.isOpen();
    }

    getChatMessages(): ChatMessages {
        return this.chatMessages();
    }

    getHeaderName(): string {
        return this.headerName();
    }

    getSessionId(): string {
        return this.sessionId();
    }

    toggleChat(): void {
        this.isOpen.update((prev) => !prev);
    }

    startSession(): void {
        let sessionId = sessionStorage.getItem('sessionId');

        if (!sessionId) {
            sessionId = generateUUID();
            sessionStorage.setItem('sessionId', sessionId);
            this.api.createSession(sessionId).subscribe({
                next: (response) => console.log(response),
                error: (err) => console.log(err),
            });
        }

        this.sessionId.set(sessionId);
    }

    postMessageRating(messageId: string, rating: MessageRatingType): void {
        this.api.postMessageRating(messageId, rating).subscribe({
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            next: () => {},
            error: (err) => console.error('Error posting message rating:', err),
        });
    }

    updateMessageRating(messageId: string, rating: MessageRatingType): void {
        this.api.updateMessageRating(messageId, rating).subscribe({
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            next: () => {},
            error: (err) => console.error('Error updating message rating:', err),
        });
    }

    deleteMessageRating(messageId: string): void {
        this.api.deleteMessageRating(messageId).subscribe({
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            next: () => {},
            error: (err) => console.error('Error deleting message rating:', err),
        });
    }

    postSessionRating(sessionId: string, rating: number): void {
        this.api.postSessionRating(sessionId, rating).subscribe({
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            next: () => {},
            error: (err) => console.error('Error posting session rating:', err),
        });
    }

    postSessionFeedback(sessionId: string, feedback: string): void {
        this.api.postSessionFeedback(sessionId, feedback).subscribe({
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            next: () => {},
            error: (err) => console.error('Error posting session feedback:', err),
        });
    }

    postMessageFeedback(data: postMessageFeedbackRequestDTO): void {
        this.api.postMessageFeedback(data).subscribe({
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            next: () => {},
            error: (err) => console.error('Error posting message feedback:', err),
        });
    }

    postMessageReport(data: PostMessageReportRequestDTO): void {
        this.api.postMessageReport(data).subscribe({
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            next: () => {},
            error: (err) => console.error('Error posting message report:', err),
        });
    }

    sendMessage(): void {
        const input = this.userInput().trim();
        if (!input) {
            return;
        }

        this.userInput.set('');

        const userChatMessage: ChatMessage = {
            id: generateUUID(),
            text: input,
            sender: SenderType.User,
            status: MessageStatusType.Received,
            time: new Date(),
        };
        this.chatMessages.update((prev) => [...prev, userChatMessage]);

        const botChatMessage: ChatMessage = {
            id: generateUUID(),
            text: '',
            sender: SenderType.Bot,
            status: MessageStatusType.Pending,
            time: new Date(),
        };
        this.chatMessages.update((prev) => [...prev, botChatMessage]);

        setTimeout(() => this.scrollToBottom(), CHAT_SCROLL_DELAY_MS);

        const data: SendMessageRequestDTO = {
            sessionId: this.sessionId(),
            channelId: environment.channelId,
            input: input,
            responseMessageId: botChatMessage.id,
        };

        this.api.sendMessage(data).subscribe((response) => {
            console.log(response);
        });
    }

    startPollingMessages(): void {
        const data = {
            sessionId: this.sessionId(),
        };

        this.pollingSubscription = interval(CHAT_POLLING_INTERVAL_MS)
            .pipe(mergeMap(() => this.api.pollMessages(data)))
            .subscribe((response: PollMessagesResponseDTO) => {
                console.log(response);

                const messages = response.messages || [];

                if (messages && messages.length === 0) {
                    return;
                }

                messages.forEach((msg: PollMessagesResponseMessage) => {
                    this.chatMessages.update((currentMessages) => this.processSingleMessage(currentMessages, msg));
                });

                setTimeout(() => this.scrollToBottom(), CHAT_SCROLL_DELAY_MS);
            });
    }

    unsubscribeAll(): void {
        if (this.pollingSubscription) {
            this.pollingSubscription.unsubscribe();
            this.pollingSubscription = null;
        }
    }

    private processSingleMessage(currentMessages: ChatMessage[], newMsg: PollMessagesResponseMessage): ChatMessage[] {
        const updatedMessages = [...currentMessages];
        const pendingIndex = this.findPendingMessageIndex(updatedMessages);

        if (pendingIndex !== -1) {
            // TODO: insert message by id, not by pending index
            this.updateExistingMessage(updatedMessages, pendingIndex, newMsg);
        } else {
            this.addNewMessage(updatedMessages, newMsg);
        }

        return updatedMessages;
    }

    private findPendingMessageIndex(messages: ChatMessage[]): number {
        return messages.findIndex((msg) => msg.status === MessageStatusType.Pending);
    }

    private updateExistingMessage(messages: ChatMessage[], index: number, newMsg: PollMessagesResponseMessage): void {
        messages[index] = {
            ...messages[index],
            text: newMsg.text,
            status: MessageStatusType.Received,
            time: new Date(),
        };
    }

    private addNewMessage(messages: ChatMessage[], newMsg: PollMessagesResponseMessage): void {
        messages.push({
            id: generateUUID(), // TODO: get id UUID from poll message api
            text: newMsg.text,
            sender: SenderType.Bot,
            status: MessageStatusType.Received,
            time: new Date(),
        });
    }

    setContainerRef(container: ElementRef): void {
        this.chatContainer.set(container);
    }

    scrollToBottom(): void {
        const container = this.chatContainer();
        if (container?.nativeElement) {
            container.nativeElement.scroll({
                top: container.nativeElement.scrollHeight,
                behavior: 'smooth',
            });
        }
    }
}
