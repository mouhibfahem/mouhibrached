import { Component, AfterViewInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './analytics.component.html',
  styleUrls: ['./analytics.component.scss']
})
export class AnalyticsComponent implements AfterViewInit {
  @ViewChild('salesChart') salesChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('categoriesChart') categoriesChartRef!: ElementRef<HTMLCanvasElement>;

  ngAfterViewInit(): void {
    this.renderSalesChart();
    this.renderCategoriesChart();
  }

  private renderSalesChart(): void {
    const ctx = this.salesChartRef.nativeElement.getContext('2d')!;
    new Chart(ctx, {
      type: 'line',
      data: {
        labels: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin'],
        datasets: [{
          label: 'Ventes',
          data: [22000, 28000, 32000, 45000, 38000, 52000],
          borderColor: '#8B7355',
          backgroundColor: 'rgba(139,115,85,0.08)',
          tension: 0.3,
          fill: true
        }]
      },
      options: { responsive: true, plugins: { legend: { display: false } } }
    });
  }

  private renderCategoriesChart(): void {
    const ctx = this.categoriesChartRef.nativeElement.getContext('2d')!;
    new Chart(ctx, {
      type: 'pie',
      data: {
        labels: ['Ordinateurs', 'Téléphones', 'Gaming', 'TV & Audio'],
        datasets: [{
          data: [45, 25, 20, 10],
          backgroundColor: ['#8B7355','#A99276','#7D8CA3','#C17C54']
        }]
      },
      options: { responsive: true }
    });
  }
}
