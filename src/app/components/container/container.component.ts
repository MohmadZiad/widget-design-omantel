import { Component, computed, inject, OnDestroy, OnInit } from '@angular/core';
import { ChatToggleComponent } from '../chat-toggle/chat-toggle.component';
import { ChatService } from '../../services/chat.service';
import { HeaderComponent } from '../header/header.component';
import { FooterComponent } from '../footer/footer.component';
import { ContentComponent } from '../content/content.component';
import { version } from '../../../../package.json';
import { MatCard } from '@angular/material/card';
import { DialogService } from '../../services/dialog.service';

@Component({
    selector: 'app-container',
    standalone: true,
    imports: [ChatToggleComponent, HeaderComponent, FooterComponent, ContentComponent, MatCard],
    templateUrl: './container.component.html',
    styleUrl: './container.component.css',
})
export class ContainerComponent implements OnInit, OnDestroy {
    private chatService = inject(ChatService);
    private dialogService = inject(DialogService);

    isOpen = computed(() => this.chatService.getIsOpen());

    ngOnInit(): void {
        this.showAppInfo();
    }

    private showAppInfo() {
        console.group('Application Info');
        console.log('version:', version);
        console.groupEnd();
    }

    ngOnDestroy(): void {
        for (const service of [this.chatService, this.dialogService]) {
            service.unsubscribeAll();
        }
    }
}
