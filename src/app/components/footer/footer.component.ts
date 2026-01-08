import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatMiniFabButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatToolbar } from '@angular/material/toolbar';
import { ChatService } from '../../services/chat.service';

@Component({
    selector: 'app-footer',
    standalone: true,
    imports: [FormsModule, MatIcon, MatToolbar, MatMiniFabButton],
    templateUrl: './footer.component.html',
    styleUrl: './footer.component.css',
})
export class FooterComponent {
    private chatService = inject(ChatService);

    userInput = this.chatService.userInput;

    onClick() {
        this.chatService.sendMessage();
    }

    onEnter() {
        this.chatService.sendMessage();
    }
}
