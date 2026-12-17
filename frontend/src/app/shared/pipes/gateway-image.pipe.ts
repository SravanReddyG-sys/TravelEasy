import { ChangeDetectorRef, Inject, OnDestroy, Optional, Pipe, PipeTransform } from '@angular/core';
import { GatewayImageService } from '../../services/gateway-image.service';
import { DEFAULT_HOTEL_PLACEHOLDER, resolveImageUrl } from '../utils/image-url.util';

/**
 * Resolves relative `/api/...` image paths against `environment.apiGatewayUrl`
 * and transparently fetches ngrok-tunneled images through `HttpClient` (sending
 * `ngrok-skip-browser-warning: true`) so `<img>` elements render without ERR_NGROK_6024.
 */
@Pipe({
  name: 'gatewayImg',
  standalone: true,
  pure: false
})
export class GatewayImagePipe implements PipeTransform, OnDestroy {
  private destroyed = false;
  private lastRawUrl?: string | null;
  private readonly onImageLoaded = (): void => {
    if (!this.destroyed) {
      this.cdr.markForCheck();
    }
  };

  constructor(
    private readonly cdr: ChangeDetectorRef,
    @Optional() @Inject(GatewayImageService) private readonly gatewayImageService?: GatewayImageService | null
  ) {}

  transform(url?: string | null, fallback: string = DEFAULT_HOTEL_PLACEHOLDER): string {
    if (!this.gatewayImageService) {
      return resolveImageUrl(url, fallback);
    }

    if (this.lastRawUrl && this.lastRawUrl !== url) {
      this.gatewayImageService.removeListener(this.lastRawUrl, this.onImageLoaded);
    }
    this.lastRawUrl = url;

    return this.gatewayImageService.getDisplayUrl(url, fallback, this.onImageLoaded);
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.gatewayImageService?.removeListener(this.lastRawUrl, this.onImageLoaded);
  }
}
